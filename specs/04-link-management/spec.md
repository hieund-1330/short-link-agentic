# Feature Specification: Quản Lý và Thống Kê Link

**Feature Branch**: `04-link-management`  
**Created**: 2025-12-31  
**Status**: Draft  
**Input**: User description: "Quản lý và thống kê link"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem danh sách các link đã tạo (Priority: P1)

Là người dùng, tôi muốn xem danh sách các link đã tạo trước đó để quản lý và theo dõi hiệu quả.

**Why this priority**: Giúp người dùng quản lý tập trung tất cả links đã tạo, là chức năng cơ bản của management dashboard.

**Independent Test**: Có thể test độc lập bằng cách tạo vài URLs và kiểm tra danh sách hiển thị.

**Acceptance Scenarios**:

1. **Given** Người dùng truy cập trang quản lý links, **When** trang tải, **Then** hiển thị danh sách tất cả short URLs đã tạo.
2. **Given** Có nhiều links, **When** xem danh sách, **Then** hiển thị phân trang với 20 links mỗi trang.
3. **Given** Người dùng chưa tạo link nào, **When** xem danh sách, **Then** hiển thị thông báo "Chưa có link nào được tạo".

---

### User Story 2 - Xem thông tin chi tiết của một link (Priority: P1)

Là người dùng, tôi muốn xem URL gốc, ngày tạo, số lượt truy cập, thống kê cơ bản theo thời gian.

**Why this priority**: Cung cấp thông tin đầy đủ để người dùng đánh giá hiệu quả của từng link cụ thể.

**Independent Test**: Có thể test bằng cách click vào một link trong danh sách và kiểm tra thông tin hiển thị.

**Acceptance Scenarios**:

1. **Given** Người dùng click vào một link trong danh sách, **When** trang detail tải, **Then** hiển thị đầy đủ thông tin link.
2. **Given** Link mới tạo chưa có click, **When** xem detail, **Then** hiển thị số lượt truy cập là 0.
3. **Given** Link có nhiều clicks, **When** xem detail, **Then** hiển thị biểu đồ thống kê cơ bản theo ngày.

---

### User Story 3 - Tìm kiếm và lọc links (Priority: P2)

Là người dùng, tôi muốn tìm kiếm links theo URL gốc hoặc short code để nhanh chóng tìm được link cần quản lý.

**Why this priority**: Khi có nhiều links, chức năng tìm kiếm giúp tiết kiệm thời gian nhưng không phải MVP critical.

**Independent Test**: Có thể test bằng cách nhập từ khóa và kiểm tra kết quả lọc.

**Acceptance Scenarios**:

1. **Given** Người dùng nhập từ khóa vào ô tìm kiếm, **When** search, **Then** lọc danh sách chỉ hiển thị links khớp.
2. **Given** Người dùng tìm theo short code, **When** search, **Then** highlight chính xác short code khớp.
3. **Given** Người dùng tìm theo URL gốc, **When** search, **Then** hiển thị links chứa từ khóa trong URL gốc.

---

### User Story 4 - Sắp xếp links theo các tiêu chí (Priority: P2)

Là người dùng, tôi muốn sắp xếp links theo ngày tạo, số lượt click để xác định links hiệu quả nhất.

**Why this priority**: Giúp người dùng nhanh chóng xác định links hoạt động tốt nhất, nhưng không cần thiết cho MVP.

**Independent Test**: Có thể test bằng cách click các tiêu đề cột và kiểm tra thứ tự sắp xếp.

**Acceptance Scenarios**:

1. **Given** Người dùng click "Ngày tạo", **When** sắp xếp, **Then** links được sắp xếp từ mới nhất đến cũ nhất.
2. **Given** Người dùng click "Số clicks", **When** sắp xếp, **Then** links được sắp xếp từ nhiều clicks nhất.
3. **Given** Người dùng click lại cùng tiêu đề, **When** sắp xếp, **Then** đảo ngược thứ tự sắp xếp.

---

### User Story 5 - Xóa/vô hiệu hóa link (Priority: P3)

Là người dùng, tôi muốn xóa hoặc vô hiệu hóa các links không còn sử dụng để giữ dashboard gọn gàng.

**Why this priority**: Chức năng maintenance, có thể triển khai sau khi các features chính hoàn thiện.

**Independent Test**: Có thể test bằng cách click nút xóa và xác nhận link biến mất khỏi danh sách.

**Acceptance Scenarios**:

1. **Given** Người dùng click nút xóa, **When** xác nhận, **Then** link bị xóa vĩnh viễn và redirect 404.
2. **Given** Người dùng chọn vô hiệu hóa, **When** áp dụng, **Then** link vẫn tồn tại nhưng redirect thông báo không hiệu lực.
3. **Given** Người dùng xóa nhầm, **When** trong 24h, **Then** có thể khôi phục lại link.

---

### Edge Cases

- Điều gì xảy ra khi người dùng có hàng nghìn links?
- Hệ thống xử lý khi có nhiều người cùng thời quản lý links?
- Khi một link bị xóa thì analytics của nó có bị xóa theo không?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST hiển thị danh sách tất cả short URLs người dùng đã tạo.
- **FR-002**: System MUST hiển thị thông tin chi tiết cho mỗi link (URL gốc, short URL, ngày tạo, clicks).
- **FR-003**: System MUST hỗ trợ phân trang khi danh sách links quá dài.
- **FR-004**: System MUST cho phép tìm kiếm links theo short code hoặc URL gốc.
- **FR-005**: System MUST hỗ trợ sắp xếp links theo ngày tạo và số lượt click.
- **FR-006**: System MUST hiển thị thống kê cơ bản (biểu đồ) cho mỗi link.
- **FR-007**: System MUST có chức năng xóa/vô hiệu hóa links.
- **FR-008**: System MUST có responsive design cho mobile management.

### Key Entities

- **LinkCollection**: Tập hợp tất cả links của người dùng với metadata.
- **LinkSummary**: Thông tin tóm tắt của mỗi link trong danh sách.
- **LinkDetail**: Thông tin đầy đủ bao gồm analytics summary.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Danh sách links tải trong <1 giây kể cả với 10,000 links.
- **SC-002**: 95% người dùng tìm được link cần thiết trong <10 giây.
- **SC-003**: Tỷ lệ người dùng quay lại quản lý links đạt 70% trong tuần đầu tiên.
- **SC-004**: Hệ thống hỗ trợ 50 concurrent users quản lý links cùng lúc.
- **SC-005**: 90% người dùng thành công thực hiện các actions quản lý cơ bản.
