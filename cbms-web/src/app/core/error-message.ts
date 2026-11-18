import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

export function errorMessage(error: unknown): string {
  if (error instanceof TimeoutError) return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.';
  if (!(error instanceof HttpErrorResponse))
    return 'Không thể hoàn tất thao tác. Vui lòng thử lại.';
  if (error.status === 0) return 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.status === 403)
    return 'Bạn không có quyền thực hiện thao tác này hoặc phiên xác nhận đã hết hạn.';
  if (error.status === 404) return 'Không tìm thấy dữ liệu yêu cầu. Vui lòng tải lại danh sách.';
  if (error.status === 409)
    return 'Dữ liệu đã tồn tại hoặc vừa thay đổi. Vui lòng tải lại trước khi tiếp tục.';
  if (error.status >= 500) return 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.';
  if (error.status === 400 || error.status === 422) {
    const body: unknown = error.error;
    if (
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof body.message === 'string'
    ) {
      // Validation messages are part of the backend contract; never surface arbitrary HTML/stack traces.
      if (body.message.length <= 500 && !/[<>]|\bat\s+\w+[.$]\w+\(/.test(body.message))
        return body.message;
    }
    return 'Thông tin chưa hợp lệ hoặc thao tác không phù hợp với trạng thái hiện tại.';
  }
  return 'Không thể hoàn tất thao tác. Vui lòng thử lại.';
}
