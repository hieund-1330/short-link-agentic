# Feature Specification: Theo Dõi Lượt Truy Cập

**Feature Branch**: `03-analytics-dashboard`  
**Created**: 2025-12-31  
**Status**: Draft  
**Input**: User description: "Theo dõi lượt truy cập"

## Clarifications

### Session 2025-12-31
- Q: Real-time analytics cập nhật bao lâu một lần? → A: 30 giây (near real-time, tiết kiệm resource)
- Q: Click data retention period? → A: Vĩnh viễn - Lưu tất cả data

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem thống kê tổng quan (Priority: P1)

Là người tạo link, tôi muốn xem số lượt click của link mình đã tạo để biết mức độ hiệu quả.

**Why this priority**: Đây là giá trị cốt lõi của URL shortener - giúp người dùng đo lường hiệu quả của links.

**Independent Test**: Có thể test độc lập bằng cách tạo short URL, truy cập vài lần, rồi xem thống kê.

**Acceptance Scenarios**:

1. **Given** Người dùng truy cập trang analytics của short URL, **When** trang tải, **Then** hiển thị tổng số lượt click.
2. **Given** Short URL chưa có ai truy cập, **When** xem analytics, **Then** hiển thị "Chưa có lượt truy cập".
3. **Given** Có nhiều lượt truy cập, **When** xem analytics, **Then** số được cập nhật real-time.

---

### User Story 2 - Xem thống kê theo thời gian (Priority: P1)

Là người tạo link, tôi muốn xem thống kê clicks theo ngày/tuần để phân tích xu hướng.

**Why this priority**: Giúp người dùng hiểu được pattern traffic và tối ưu chiến dịch marketing.

**Independent Test**: Có thể test bằng cách tạo traffic trong các ngày khác nhau và kiểm tra biểu đồ.

**Acceptance Scenarios**:

1. **Given** Người dùng chọn view theo ngày, **When** tải analytics, **Then** hiển thị biểu đồ cột clicks mỗi ngày.
2. **Given** Người dùng chọn view theo tuần, **When** tải analytics, **Then** hiển thị tổng clicks mỗi tuần.
3. **Given** Người dùng chọn khoảng thời gian tùy chỉnh, **When** áp dụng, **Then** lọc dữ liệu theo khoảng đã chọn.

---

### User Story 3 - Xem analytics mà không cần login (Priority: P1)

Là một người dùng, tôi có thể xem analytics của link mà không cần đăng nhập.

**Why this priority**: MVP yêu cầu không có authentication để giảm friction cho người dùng.

**Independent Test**: Có thể test trực tiếp bằng cách truy cập analytics page của public short URL.

**Acceptance Scenarios**:

1. **Given** Người dùng truy cập URL analytics của short link, **When** chưa login, **Then** vẫn xem được thống kê.
2. **Given** Người dùng chia sẻ link analytics, **When** người khác click, **Then** họ cũng xem được thống kê.
3. **Given** Có nhiều người xem cùng lúc, **When** truy cập analytics, **Then** hệ thống vẫn hoạt động bình thường.

---

### User Story 4 - Xuất dữ liệu analytics (Priority: P2)

Là người tạo link, tôi muốn xuất dữ liệu analytics ra file CSV để báo cáo.

**Why this priority**: Hỗ trợ business users cần export data cho báo cáo, nhưng không phải MVP critical.

**Independent Test**: Có thể test bằng cách click nút export và kiểm tra file CSV được tạo.

**Acceptance Scenarios**:

1. **Given** Người dùng click nút Export CSV, **When** file được tạo, **Then** chứa đầy đủ timestamps và số liệu.
2. **Given** Người dùng chọn khoảng thời gian trước khi export, **When** export, **Then** file chỉ chứa data trong khoảng đó.
3. **Given** Dữ liệu lớn, **When** export, **Then** file được tạo trong <10 giây.

---

### Edge Cases

- Điều gì xảy ra khi short URL có hàng triệu clicks?
- Hệ thống xử lý khi có nhiều người xem analytics cùng lúc?
- Khi timezone khác nhau thì thống kê được tính như thế nào?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST hiển thị tổng số lượt click cho mỗi short URL.
- **FR-002**: System MUST hỗ trợ view analytics theo ngày và theo tuần.
- **FR-003**: System MUST cho phép xem analytics mà không cần authentication.
- **FR-004**: System MUST hiển thị biểu đồ trực quan cho dữ liệu theo thời gian.
- **FR-005**: System MUST cập nhật số liệu real-time khi có clicks mới.
- **FR-006**: System MUST hỗ trợ lọc analytics theo khoảng thời gian tùy chỉnh.
- **FR-007**: System MUST hiển thị các metrics bổ sung (unique clicks, devices, locations).
- **FR-008**: System MUST có responsive design cho mobile viewing.
- **FR-009**: System MUST lưu trữ click data vĩnh viễn không tự động xóa.

### Key Entities

- **AnalyticsData**: Chứa aggregated data cho mỗi short URL theo các mốc thời gian.
- **ClickEvent**: Mỗi lượt click individual với timestamp, IP, user agent, referrer.
- **TimeSeriesData**: Dữ liệu time-series cho việc vẽ biểu đồ.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Analytics page tải trong <2 giây kể cả với 1 triệu clicks.
- **SC-002**: Data được cập nhật near real-time với độ trễ <30 giây.
- **SC-003**: 95% người dùng có thể hiểu được các metrics hiển thị.
- **SC-004**: Hệ thống xử lý được 100 concurrent users xem analytics cùng lúc.
- **SC-005**: Tỷ lệ chuyển đổi từ tạo link đến xem analytics đạt 60%.
