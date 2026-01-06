# Feature Specification: Truy Cập Link Rút Gọn

**Feature Branch**: `02-url-redirect`  
**Created**: 2025-12-31  
**Status**: Draft  
**Input**: User description: "Truy cập link rút gọn"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Redirect từ short URL đến URL gốc (Priority: P1)

Là một người dùng cuối, khi tôi truy cập vào link rút gọn, tôi được chuyển hướng tới URL gốc ngay lập tức.

**Why this priority**: Đây là chức năng cốt lõi để short URLs hoạt động, không có nó thì short URLs vô dụng.

**Independent Test**: Có thể test độc lập bằng cách tạo short URL và truy cập nó để kiểm tra redirect.

**Acceptance Scenarios**:

1. **Given** Người dùng truy cập short URL hợp lệ, **When** request được gửi, **Then** hệ thống redirect đến URL gốc trong <200ms.
2. **Given** Người dùng truy cập short URL không tồn tại, **When** request được gửi, **Then** hiển thị trang 404 thân thiện.
3. **Given** Người dùng truy cập short URL đã bị vô hiệu hóa, **When** request được gửi, **Then** hiển thị thông báo link không còn hiệu lực.

---

### User Story 2 - Theo dõi analytics khi redirect (Priority: P1)

Là người tạo link, tôi muốn mỗi lượt truy cập vào short URL được ghi lại để theo dõi hiệu quả.

**Why this priority**: Analytics là giá trị cốt lõi của URL shortener, giúp đo lường hiệu quả marketing.

**Independent Test**: Có thể test bằng cách truy cập short URL và kiểm tra analytics được ghi nhận.

**Acceptance Scenarios**:

1. **Given** Short URL được truy cập, **When** redirect xảy ra, **Then** hệ thống ghi nhận 1 lượt click cho URL đó.
2. **Given** Short URL được truy cập nhiều lần, **When** redirect xảy ra, **Then** mỗi click được ghi nhận riêng biệt.
3. **Given** Short URL được truy cập, **When** redirect xảy ra, **Then** hệ thống ghi nhận thời gian truy cập và thông tin device cơ bản.

---

### User Story 3 - Hỗ trợ QR Code redirect (Priority: P2)

Là một người dùng, tôi có thể quét QR code chứa short URL và được redirect như bình thường.

**Why this priority**: QR code ngày càng phổ biến cho marketing offline, nhưng không phải yêu cầu bắt buộc cho MVP.

**Independent Test**: Có thể test bằng cách tạo QR code từ short URL và quét để kiểm tra redirect.

**Acceptance Scenarios**:

1. **Given** QR code chứa short URL hợp lệ, **When** được quét, **Then** hệ thống redirect đến URL gốc.
2. **Given** QR code chứa short URL không tồn tại, **When** được quét, **Then** hiển thị trang 404 thân thiện cho mobile.

---

### Edge Cases

- Điều gì xảy ra khi URL gốc không còn tồn tại (404)?
- Hệ thống xử lý khi có quá nhiều request cùng lúc đến một short URL?
- Khi người dùng cố gắng truy cập short URL với các phương thức HTTP khác nhau?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST redirect từ short URL đến URL gốc khi truy cập.
- **FR-002**: System MUST hoàn thành redirect trong <200ms theo yêu cầu performance.
- **FR-003**: System MUST ghi nhận analytics cho mỗi lượt truy cập thành công.
- **FR-004**: System MUST hiển thị trang 404 thân thiện khi short URL không tồn tại.
- **FR-005**: System MUST hỗ trợ redirect qua cả HTTP và HTTPS.
- **FR-006**: System MUST ghi nhận timestamp và user agent cho mỗi click.
- **FR-007**: System NOT hiển thị giao diện trung gian, redirect phải trực tiếp.
- **FR-008**: System MUST hoạt động trên mọi trình duyệt và thiết bị mobile.

### Key Entities

- **ClickLog**: Ghi nhận mỗi lượt truy cập, chứa short code, timestamp, IP, user agent.
- **RedirectStats**: Tổng hợp số liệu redirect cho mỗi short URL theo thời gian.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 99.9% redirects hoàn thành trong <200ms.
- **SC-002**: 100% clicks được ghi nhận chính xác vào analytics.
- **SC-003**: Hệ thống xử lý được 10,000 concurrent redirects mà không có degradation.
- **SC-004**: Tỷ lệ redirect thành công đạt 99.99% (trừ các URL gốc đã die).
- **SC-005**: Không có data loss khi ghi analytics dưới high load.
