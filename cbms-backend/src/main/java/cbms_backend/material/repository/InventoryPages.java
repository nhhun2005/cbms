package cbms_backend.material.repository;

import cbms_backend.core.paging.PageQuery;
import cbms_backend.core.paging.PageReader;
import cbms_backend.core.paging.PageResult;
import cbms_backend.material.entity.StockMovementType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class InventoryPages {
    private final PageReader reader;

    public record MaterialRow(UUID id, String name, String description, String unit, Double quantity,
                              Double price, String imageUrl, Instant updatedAt, Boolean used) {}
    public record SupplierRow(UUID id, String name, String contact, Boolean used) {}
    public record Source(UUID id, String name) {}
    public record Movement(UUID id, UUID materialId, String materialName, UUID supplierId, String supplierName,
                           UUID orderId, StockMovementType type, Double quantity, Double currentMaterialQuantity,
                           Instant createdAt, String reason, UUID correctedBy, Instant voidedAt, Boolean closedOrder) {}

    public record IssuedMaterial(UUID id, String name, String unit, Double quantity) {}

    public PageResult<IssuedMaterial> issuedMaterials(PageQuery page, UUID orderId) {
        // Page distinct materials so the count and quantity both cover all active issues.
        String issues = """
                from StockMovement sm join sm.order o
                where o.id = :orderId and o.status <> CANCELED
                  and sm.type = OUT and sm.voidedAt is null
                """;
        return reader.read(page, IssuedMaterial.class,
                "m.id, m.name, m.unit, (select sum(sm.quantity) " + issues + " and sm.material = m)",
                "from Material m where m.id in (select sm.material.id " + issues + ")",
                "m.name, m.id", Map.of("orderId", orderId));
    }

    public PageResult<MaterialRow> materials(PageQuery page) {
        return reader.read(page, MaterialRow.class, """
                m.id, m.name, m.description, m.unit, m.quantity, m.price, m.imageUrl, m.updatedAt,
                exists (select 1 from StockMovement sm where sm.material = m)
                """, """
                from Material m where locate(lower(:q), lower(m.name)) > 0
                    or locate(lower(:q), lower(cast(m.id as String))) > 0
                """, "m.name, m.id", Map.of("q", page.query()));
    }

    public PageResult<SupplierRow> suppliers(PageQuery page) {
        return reader.read(page, SupplierRow.class, """
                s.id, s.name, s.contact, exists (select 1 from StockMovement sm where sm.supplier = s)
                """, """
                from Supplier s where locate(lower(:q), lower(s.name)) > 0
                    or locate(lower(:q), lower(s.contact)) > 0
                """, "s.name, s.id", Map.of("q", page.query()));
    }

    // Inventory readers may see supplier names already present in history, never directory contacts.
    public PageResult<Source> sources(PageQuery page) {
        return reader.read(page, Source.class, "s.id, s.name", """
                from Supplier s where exists (select 1 from StockMovement sm where sm.supplier = s)
                    and locate(lower(:q), lower(s.name)) > 0
                """, "s.name, s.id", Map.of("q", page.query()));
    }

    public PageResult<Movement> history(PageQuery page, StockMovementType type, UUID materialId,
                                        UUID supplierId, Instant from, Instant to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
        }
        var params = new HashMap<String, Object>();
        String source = """
                from StockMovement sm join sm.material m left join sm.supplier s left join sm.order o
                where (:type is null or sm.type = :type)
                  and (:materialId is null or m.id = :materialId)
                  and (:supplierId is null or s.id = :supplierId)
                  and sm.createdAt >= coalesce(:fromDate, sm.createdAt)
                  and sm.createdAt <= coalesce(:toDate, sm.createdAt)
                """;
        params.put("type", type);
        params.put("materialId", materialId);
        params.put("supplierId", supplierId);
        params.put("fromDate", from);
        params.put("toDate", to);
        return reader.read(page, Movement.class, """
                sm.id, m.id, m.name, s.id, s.name, o.id, sm.type, sm.quantity, m.quantity,
                sm.createdAt, sm.reason, sm.correctedBy, sm.voidedAt,
                case when o.status in (CANCELED, COMPLETED) then true else false end
                """, source, "sm.createdAt desc, sm.id desc", params);
    }
}
