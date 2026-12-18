package cbms_backend.core.paging;

public record PageQuery(Integer page, Integer size, String query) {
    public static void validateOffset(int page, int size) {
        if ((long) page * size > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Page offset exceeds the supported range");
        }
    }

    public PageQuery {
        if (page == null) page = 0;
        if (size == null) size = 15;
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Invalid page or size (1–100)");
        }
        validateOffset(page, size);
        query = query == null ? "" : query.strip();
    }
}
