import type { LinkSummary } from '@/lib/db/links-queries';

export interface ExportOptions {
  format: 'csv' | 'json' | 'xlsx';
  includeAnalytics?: boolean;
  dateRange?: {
    from: Date;
    to: Date;
  };
}

export class LinkExporter {
  static async exportLinks(
    links: LinkSummary[],
    options: ExportOptions = { format: 'csv' }
  ): Promise<void> {
    switch (options.format) {
      case 'csv':
        return this.exportToCSV(links, options);
      case 'json':
        return this.exportToJSON(links, options);
      case 'xlsx':
        return this.exportToXLSX(links, options);
      default:
        throw new Error(`Unsupported export format: ${options.format}`);
    }
  }

  private static async exportToCSV(
    links: LinkSummary[],
    options: ExportOptions
  ): Promise<void> {
    const headers = [
      'Short Code',
      'Original URL',
      'Title',
      'Description',
      'Tags',
      'Status',
      'Total Clicks',
      'Unique Clicks',
      'Last Clicked',
      'Created At',
      'Activity Status'
    ];

    const csvContent = [
      headers.join(','),
      ...links.map(link => [
        link.shortCode,
        `"${this.escapeCsvField(link.originalUrl)}"`,
        `"${this.escapeCsvField(link.title || '')}"`,
        `"${this.escapeCsvField(link.description || '')}"`,
        `"${this.escapeCsvField(link.tags || '')}"`,
        link.isActive ? 'Active' : 'Inactive',
        link.totalClicks,
        link.uniqueClicks,
        link.lastClickedAt ? link.lastClickedAt.toISOString() : '',
        link.createdAt.toISOString(),
        link.activityStatus
      ].join(','))
    ].join('\n');

    this.downloadFile(csvContent, 'links.csv', 'text/csv');
  }

  private static async exportToJSON(
    links: LinkSummary[],
    options: ExportOptions
  ): Promise<void> {
    const exportData = {
      exportedAt: new Date().toISOString(),
      totalLinks: links.length,
      links: links.map(link => ({
        shortCode: link.shortCode,
        originalUrl: link.originalUrl,
        title: link.title,
        description: link.description,
        tags: link.tags ? link.tags.split(',').filter(t => t.trim()) : [],
        status: link.isActive ? 'active' : 'inactive',
        analytics: {
          totalClicks: link.totalClicks,
          uniqueClicks: link.uniqueClicks,
          lastClickedAt: link.lastClickedAt,
          activityStatus: link.activityStatus
        },
        dates: {
          createdAt: link.createdAt,
          updatedAt: link.updatedAt,
          expiresAt: link.expiresAt
        }
      }))
    };

    const jsonContent = JSON.stringify(exportData, null, 2);
    this.downloadFile(jsonContent, 'links.json', 'application/json');
  }

  private static async exportToXLSX(
    links: LinkSummary[],
    options: ExportOptions
  ): Promise<void> {
    // For XLSX export, we'll create a simple HTML table that can be opened in Excel
    const headers = [
      'Short Code',
      'Original URL',
      'Title',
      'Description',
      'Tags',
      'Status',
      'Total Clicks',
      'Unique Clicks',
      'Last Clicked',
      'Created At',
      'Activity Status'
    ];

    const htmlContent = `
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            table { border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .active { color: green; }
            .inactive { color: red; }
          </style>
        </head>
        <body>
          <h2>Link Export - ${new Date().toLocaleDateString()}</h2>
          <table>
            <thead>
              <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${links.map(link => `
                <tr>
                  <td>/${link.shortCode}</td>
                  <td>${this.escapeHtml(link.originalUrl)}</td>
                  <td>${this.escapeHtml(link.title || '')}</td>
                  <td>${this.escapeHtml(link.description || '')}</td>
                  <td>${this.escapeHtml(link.tags || '')}</td>
                  <td class="${link.isActive ? 'active' : 'inactive'}">
                    ${link.isActive ? 'Active' : 'Inactive'}
                  </td>
                  <td>${link.totalClicks}</td>
                  <td>${link.uniqueClicks}</td>
                  <td>${link.lastClickedAt ? link.lastClickedAt.toLocaleDateString() : 'Never'}</td>
                  <td>${link.createdAt.toLocaleDateString()}</td>
                  <td>${link.activityStatus}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <p><strong>Total Links:</strong> ${links.length}</p>
          <p><strong>Exported:</strong> ${new Date().toLocaleString()}</p>
        </body>
      </html>
    `;

    this.downloadFile(htmlContent, 'links.xls', 'application/vnd.ms-excel');
  }

  private static escapeCsvField(field: string): string {
    return field.replace(/"/g, '""');
  }

  private static escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private static downloadFile(
    content: string,
    filename: string,
    mimeType: string
  ): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
  }

  static getExportStats(links: LinkSummary[]): {
    totalLinks: number;
    activeLinks: number;
    totalClicks: number;
    totalUniqueClicks: number;
    averageClicksPerLink: number;
    mostActiveLink: LinkSummary | null;
  } {
    const activeLinks = links.filter(link => link.isActive).length;
    const totalClicks = links.reduce((sum, link) => sum + link.totalClicks, 0);
    const totalUniqueClicks = links.reduce((sum, link) => sum + link.uniqueClicks, 0);
    const averageClicksPerLink = links.length > 0 ? totalClicks / links.length : 0;
    const mostActiveLink = links.reduce((max, link) => 
      link.totalClicks > (max?.totalClicks || 0) ? link : max, null as LinkSummary | null
    );

    return {
      totalLinks: links.length,
      activeLinks,
      totalClicks,
      totalUniqueClicks,
      averageClicksPerLink,
      mostActiveLink
    };
  }
}

// Utility function for client-side export
export const exportLinks = (
  links: LinkSummary[],
  format: 'csv' | 'json' | 'xlsx' = 'csv'
): Promise<void> => {
  return LinkExporter.exportLinks(links, { format });
};
