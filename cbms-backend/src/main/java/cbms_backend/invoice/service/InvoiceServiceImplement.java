package cbms_backend.invoice.service;

import cbms_backend.core.config.TaxConfig;
import cbms_backend.core.exception.InvoiceAlreadyExistsException;
import cbms_backend.core.exception.InvoiceNotExistsException;
import cbms_backend.core.exception.OrderNotExistsException;
import cbms_backend.core.util.ApiResponse;
import cbms_backend.invoice.dto.CreateCustomPriceInvoiceRequest;
import cbms_backend.invoice.dto.CreateInvoiceRequest;
import cbms_backend.invoice.dto.InvoiceResponse;
import cbms_backend.invoice.dto.UpdateInvoiceRequest;
import cbms_backend.invoice.entity.Invoice;
import cbms_backend.invoice.repository.InvoiceRepository;
import cbms_backend.material.entity.StockMovementType;
import cbms_backend.material.repository.StockMovementRepository;
import cbms_backend.order.entity.Order;
import cbms_backend.order.entity.OrderStatus;
import cbms_backend.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InvoiceServiceImplement implements InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final OrderRepository orderRepository;
    private final StockMovementRepository stockMovementRepository;
    private final TaxConfig taxConfig;

    @Override
    @Transactional
    public ApiResponse<InvoiceResponse> createInvoice(CreateInvoiceRequest request) {
        return issue(request.orderId(), request.discount(), null, "Invoice created successfully");
    }

    @Override
    @Transactional
    public ApiResponse<InvoiceResponse> createCustomPriceInvoice(CreateCustomPriceInvoiceRequest request) {
        return issue(request.orderId(), null, request.customPrice(), "Invoice with custom price created successfully");
    }

    private ApiResponse<InvoiceResponse> issue(UUID orderId, Double discount, Double customPrice, String message) {
        Order order = findOrderForIssuance(orderId);
        BigDecimal subtotal = money(calculateOrderSubtotal(orderId));
        double taxRate = taxConfig.getTaxRate();
        Pricing pricing = price(subtotal, taxRate, discount, customPrice);

        Invoice invoice = new Invoice();
        invoice.setOrder(order);
        invoice.setCustomer(order.getCustomer());
        invoice.setSubtotal(asAmount(subtotal));
        invoice.setTaxRate(taxRate);
        invoice.setDiscount(pricing.discount());
        invoice.setTotal(asAmount(pricing.total()));
        invoice.setIssuedAt(Instant.now().truncatedTo(ChronoUnit.MICROS));

        return ApiResponse.success(InvoiceResponse.fromEntity(invoiceRepository.save(invoice)), message);
    }

    @Override
    @Transactional
    public ApiResponse<InvoiceResponse> updateInvoice(UUID id, UpdateInvoiceRequest request) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new InvoiceNotExistsException("Invoice does not exist"));

        return updateInvoiceEntity(invoice, request);
    }

    @Override
    @Transactional
    public ApiResponse<InvoiceResponse> updateInvoiceByOrderId(UUID orderId, UpdateInvoiceRequest request) {
        Invoice invoice = invoiceRepository.findByOrderId(orderId)
                .orElseThrow(() -> new InvoiceNotExistsException("Invoice does not exist for order " + orderId));

        return updateInvoiceEntity(invoice, request);
    }

    private ApiResponse<InvoiceResponse> updateInvoiceEntity(Invoice invoice, UpdateInvoiceRequest request) {
        Order order = invoice.getOrder();
        if (order != null && order.getStatus() != OrderStatus.COMPLETED) {
            throw new IllegalArgumentException("Invoice updates require a completed order");
        }

        if (request.discount() != null && request.customPrice() != null) {
            throw new IllegalArgumentException("Cannot specify both discount and custom price");
        }

        Pricing pricing = price(BigDecimal.valueOf(invoice.getSubtotal()), invoice.getTaxRate(),
                request.discount(), request.customPrice());
        invoice.setDiscount(pricing.discount());
        invoice.setTotal(asAmount(pricing.total()));

        Invoice saved = invoiceRepository.save(invoice);
        return ApiResponse.success(InvoiceResponse.fromEntity(saved), "Invoice updated successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<InvoiceResponse> getInvoiceById(UUID id) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new InvoiceNotExistsException("Invoice does not exist"));

        return ApiResponse.success(InvoiceResponse.fromEntity(invoice), "Invoice retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<InvoiceResponse> getInvoiceByOrderId(UUID orderId) {
        Invoice invoice = invoiceRepository.findByOrderId(orderId)
                .orElseThrow(() -> new InvoiceNotExistsException("Invoice does not exist for order " + orderId));

        return ApiResponse.success(InvoiceResponse.fromEntity(invoice), "Invoice retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<InvoiceResponse>> getInvoicesByCustomerId(UUID customerId) {
        List<InvoiceResponse> list = invoiceRepository.findByCustomerId(customerId).stream()
                .map(InvoiceResponse::fromEntity)
                .toList();

        return ApiResponse.success(list, "Customer invoices retrieved successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<InvoiceResponse>> getAllInvoices() {
        List<InvoiceResponse> list = invoiceRepository.findAllByOrderByIssuedAtDesc().stream()
                .map(InvoiceResponse::fromEntity)
                .toList();

        return ApiResponse.success(list, "Invoices retrieved successfully");
    }

    private Order findOrderForIssuance(UUID orderId) {
        // Use the same order lock as request submission to serialize issuance.
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new OrderNotExistsException("Order does not exist"));
        if (order.getStatus() != OrderStatus.COMPLETED) {
            throw new IllegalArgumentException("Invoice issuance requires a completed order");
        }
        if (invoiceRepository.existsByOrderId(orderId)) {
            throw new InvoiceAlreadyExistsException("Invoice already exists for order " + orderId);
        }
        return order;
    }

    private BigDecimal calculateOrderSubtotal(UUID orderId) {
        return stockMovementRepository.findByOrderIdAndTypeWithMaterial(orderId, StockMovementType.OUT).stream()
                .map(movement -> number(movement.getQuantity()).multiply(
                        number(movement.getMaterial() == null ? null : movement.getMaterial().getPrice())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Pricing price(BigDecimal subtotal, double taxRate, Double discount, Double customPrice) {
        BigDecimal gross = money(subtotal.multiply(BigDecimal.ONE.add(number(taxRate))));
        if (customPrice != null) {
            BigDecimal custom = number(customPrice);
            if (custom.signum() < 0) throw new IllegalArgumentException("Custom price cannot be negative");
            if (custom.compareTo(gross) > 0) {
                throw new IllegalArgumentException("Custom price (" + custom + ") cannot exceed standard total (" + gross + ")");
            }
            BigDecimal total = money(custom);
            double ratio = gross.signum() == 0 ? 0 : gross.subtract(total).movePointRight(2)
                    .divide(gross, 2, RoundingMode.HALF_UP).doubleValue();
            return new Pricing(ratio, total);
        }
        BigDecimal rate = number(discount);
        if (rate.signum() < 0 || rate.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException("Discount must be between 0 and 100 percent");
        }
        BigDecimal roundedRate = money(rate);
        return new Pricing(roundedRate.doubleValue(), money(gross.multiply(BigDecimal.ONE.subtract(roundedRate.movePointLeft(2)))));
    }

    private BigDecimal number(Double value) {
        if (value == null) return BigDecimal.ZERO;
        if (!Double.isFinite(value)) throw new IllegalArgumentException("Giá trị hóa đơn phải là số hữu hạn.");
        return BigDecimal.valueOf(value);
    }

    private double asAmount(BigDecimal amount) {
        double value = amount.doubleValue();
        if (!Double.isFinite(value)) throw new IllegalArgumentException("Giá trị hóa đơn vượt giới hạn.");
        return value;
    }

    private BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private record Pricing(double discount, BigDecimal total) {}
}
