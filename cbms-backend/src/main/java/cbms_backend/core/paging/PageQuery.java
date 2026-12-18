package cbms_backend.core.paging;

public record PageQuery(Integer page, Integer size, String query) {
    public PageQuery {
        if (page == null) page = 0;
        if (size == null) size = 15;
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Invalid page or size (1–100)");
        }
        query = query == null ? "" : query.strip();
    }
}
