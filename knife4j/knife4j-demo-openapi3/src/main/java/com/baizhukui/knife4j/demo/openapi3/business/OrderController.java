/*
 * Copyright © 2017-2023 Knife4j(xiaoymin@foxmail.com)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */


package com.baizhukui.knife4j.demo.openapi3.business;

import com.baizhukui.knife4j.demo.openapi3.model.ApiResult;
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;

@Tag(name = "订单与嵌套模型", description = "演示多层嵌套泛型结构、幂等请求头与自引用树形 Schema 展开")
@ApiSupport(order = 2, author = "Knife4j Team")
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Operation(summary = "创建交易订单", description = "演示包含购买明细数组、配送地址子对象、币种枚举与 `Idempotency-Key` 幂等键的三层嵌套建模，服务端实时计算总价与折扣。")
    @ApiOperationSupport(order = 1, author = "Knife4j Team")
    @PostMapping
    public ApiResult<OrderDetailVO> createOrder(
                                                @Parameter(in = ParameterIn.HEADER, description = "客户端请求幂等唯一键（UUID）", required = true, example = "8f14e45f-ceea-467a-a832-9c25b8431b19") @RequestHeader("Idempotency-Key") String idempotencyKey,
                                                @Parameter(description = "是否仅执行价格试算而不实际锁库", example = "false") @RequestParam(defaultValue = "false") boolean dryRun,
                                                @RequestBody OrderCreateRequest request) {
        List<OrderItemInput> rawItems = request == null || request.getItems() == null
                ? List.of()
                : request.getItems().stream().filter(Objects::nonNull).toList();
        List<OrderItemVO> items = rawItems.isEmpty()
                ? List.of(new OrderItemVO("SKU-PRO-01", "云原生网关企业订阅（年付）", 1, new BigDecimal("1999.00")))
                : rawItems.stream()
                        .map(it -> new OrderItemVO(
                                it.getSkuCode() != null ? it.getSkuCode() : "SKU-DEMO-01",
                                it.getProductName() != null ? it.getProductName() : "标准规格商品",
                                Math.max(1, it.getQuantity()),
                                it.getUnitPrice() != null ? it.getUnitPrice() : new BigDecimal("99.00")))
                        .toList();

        BigDecimal subtotal = items.stream()
                .map(OrderItemVO::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discount = (request != null && request.getCouponCode() != null && !request.getCouponCode().isBlank())
                ? subtotal.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal payable = subtotal.subtract(discount).max(BigDecimal.ZERO);

        OrderDetailVO detail = new OrderDetailVO(
                dryRun ? "DRYRUN-20261209-001" : "ORD-20261209-8821",
                dryRun ? OrderStatus.QUOTED : OrderStatus.PENDING_PAYMENT,
                request != null && request.getCurrency() != null ? request.getCurrency() : CurrencyCode.CNY,
                subtotal,
                discount,
                payable,
                idempotencyKey,
                items,
                request != null && request.getShippingAddress() != null
                        ? request.getShippingAddress()
                        : new ShippingAddressDTO("张明", "13800138000", "浙江省", "杭州市", "西湖区文三路 90 号"),
                OffsetDateTime.now().toString());
        return ApiResult.ok(dryRun ? "试算完成" : "订单创建成功", detail);
    }

    @Operation(summary = "查询订单履约详情", description = "返回三层嵌套订单快照。可在调试面板收到响应后开启「字段说明」，直观体验 JSON 内联字段中文注释。")
    @ApiOperationSupport(order = 2, author = "Knife4j Team")
    @GetMapping("/{orderNo}")
    public ApiResult<OrderDetailVO> getOrderDetail(
                                                   @Parameter(description = "平台订单编号", example = "ORD-20261209-8821") @PathVariable String orderNo) {
        List<OrderItemVO> items = List.of(
                new OrderItemVO("SKU-PRO-01", "Knife4j 企业版技术支持订阅", 2, new BigDecimal("599.00")),
                new OrderItemVO("SKU-ADDON-09", "多集群 API 契约巡检扩展包", 1, new BigDecimal("299.00")));
        OrderDetailVO detail = new OrderDetailVO(
                orderNo,
                OrderStatus.PAID,
                CurrencyCode.CNY,
                new BigDecimal("1497.00"),
                new BigDecimal("100.00"),
                new BigDecimal("1397.00"),
                "8f14e45f-ceea-467a-a832-9c25b8431b19",
                items,
                new ShippingAddressDTO("张明", "13800138000", "浙江省", "杭州市", "西湖区文三路 90 号"),
                "2026-12-09T20:00:00+08:00");
        return ApiResult.ok(detail);
    }

    @Operation(summary = "获取商品类目树（递归 Schema）", description = "演示 `CategoryTreeNodeVO -> children: List<CategoryTreeNodeVO>` 自引用递归模型在文档 Schema 树与示例生成引擎中的安全展开。")
    @ApiOperationSupport(order = 3, author = "Knife4j Team")
    @GetMapping("/catalog-tree")
    public ApiResult<List<CategoryTreeNodeVO>> getCatalogTree() {
        CategoryTreeNodeVO root = new CategoryTreeNodeVO(
                "CAT-CLOUD",
                "开发者与云服务",
                1,
                List.of(
                        new CategoryTreeNodeVO(
                                "CAT-API",
                                "API 研发与治理",
                                2,
                                List.of(
                                        new CategoryTreeNodeVO("CAT-DOC", "OpenAPI 文档门户", 3, List.of()),
                                        new CategoryTreeNodeVO("CAT-GW", "网关聚合与鉴权", 3, List.of()))),
                        new CategoryTreeNodeVO("CAT-OBS", "可观测性与链路追踪", 2, List.of())));
        return ApiResult.ok(List.of(root));
    }

    @Schema(description = "结算币种（ISO 4217）")
    public enum CurrencyCode {
        CNY,
        USD,
        EUR
    }

    @Schema(description = "订单状态：QUOTED-仅试算，PENDING_PAYMENT-待支付，PAID-已支付，SHIPPED-已发货，CANCELLED-已取消")
    public enum OrderStatus {
        QUOTED,
        PENDING_PAYMENT,
        PAID,
        SHIPPED,
        CANCELLED
    }

    @Schema(description = "配送地址信息")
    public static class ShippingAddressDTO {

        @Schema(description = "收件人姓名", requiredMode = Schema.RequiredMode.REQUIRED, example = "张明")
        private String recipient;

        @Schema(description = "收件人联系电话", requiredMode = Schema.RequiredMode.REQUIRED, example = "13800138000")
        private String phone;

        @Schema(description = "省份/直辖市", example = "浙江省")
        private String province;

        @Schema(description = "城市", requiredMode = Schema.RequiredMode.REQUIRED, example = "杭州市")
        private String city;

        @Schema(description = "详细街道门牌地址", requiredMode = Schema.RequiredMode.REQUIRED, example = "西湖区文三路 90 号")
        private String detailAddress;

        public ShippingAddressDTO() {
        }

        public ShippingAddressDTO(String recipient, String phone, String province, String city, String detailAddress) {
            this.recipient = recipient;
            this.phone = phone;
            this.province = province;
            this.city = city;
            this.detailAddress = detailAddress;
        }

        public String getRecipient() {
            return recipient;
        }

        public void setRecipient(String recipient) {
            this.recipient = recipient;
        }

        public String getPhone() {
            return phone;
        }

        public void setPhone(String phone) {
            this.phone = phone;
        }

        public String getProvince() {
            return province;
        }

        public void setProvince(String province) {
            this.province = province;
        }

        public String getCity() {
            return city;
        }

        public void setCity(String city) {
            this.city = city;
        }

        public String getDetailAddress() {
            return detailAddress;
        }

        public void setDetailAddress(String detailAddress) {
            this.detailAddress = detailAddress;
        }
    }

    @Schema(description = "下单商品明细项")
    public static class OrderItemInput {

        @Schema(description = "商品 SKU 编码", requiredMode = Schema.RequiredMode.REQUIRED, example = "SKU-PRO-01")
        private String skuCode;

        @Schema(description = "商品名称快照", example = "Knife4j 企业版技术支持订阅")
        private String productName;

        @Schema(description = "购买数量（>= 1）", requiredMode = Schema.RequiredMode.REQUIRED, example = "2")
        private int quantity = 1;

        @Schema(description = "单价（元）", requiredMode = Schema.RequiredMode.REQUIRED, example = "599.00")
        private BigDecimal unitPrice;

        public String getSkuCode() {
            return skuCode;
        }

        public void setSkuCode(String skuCode) {
            this.skuCode = skuCode;
        }

        public String getProductName() {
            return productName;
        }

        public void setProductName(String productName) {
            this.productName = productName;
        }

        public int getQuantity() {
            return quantity;
        }

        public void setQuantity(int quantity) {
            this.quantity = quantity;
        }

        public BigDecimal getUnitPrice() {
            return unitPrice;
        }

        public void setUnitPrice(BigDecimal unitPrice) {
            this.unitPrice = unitPrice;
        }
    }

    @Schema(description = "创建交易订单请求体")
    public static class OrderCreateRequest {

        @Schema(description = "结算币种", example = "CNY")
        private CurrencyCode currency = CurrencyCode.CNY;

        @Schema(description = "优惠券抵扣码（非空时自动享受 9 折试算）", example = "SPRING10")
        private String couponCode;

        @Schema(description = "购买商品行列表", requiredMode = Schema.RequiredMode.REQUIRED)
        private List<OrderItemInput> items;

        @Schema(description = "收货地址快照", requiredMode = Schema.RequiredMode.REQUIRED)
        private ShippingAddressDTO shippingAddress;

        public CurrencyCode getCurrency() {
            return currency;
        }

        public void setCurrency(CurrencyCode currency) {
            this.currency = currency;
        }

        public String getCouponCode() {
            return couponCode;
        }

        public void setCouponCode(String couponCode) {
            this.couponCode = couponCode;
        }

        public List<OrderItemInput> getItems() {
            return items;
        }

        public void setItems(List<OrderItemInput> items) {
            this.items = items;
        }

        public ShippingAddressDTO getShippingAddress() {
            return shippingAddress;
        }

        public void setShippingAddress(ShippingAddressDTO shippingAddress) {
            this.shippingAddress = shippingAddress;
        }
    }

    @Schema(description = "订单商品结算明细")
    public static class OrderItemVO {

        @Schema(description = "商品 SKU 编码", example = "SKU-PRO-01")
        private String skuCode;

        @Schema(description = "商品名称", example = "Knife4j 企业版技术支持订阅")
        private String productName;

        @Schema(description = "购买数量", example = "2")
        private int quantity;

        @Schema(description = "成交单价", example = "599.00")
        private BigDecimal unitPrice;

        @Schema(description = "该行小计金额", example = "1198.00")
        private BigDecimal lineTotal;

        public OrderItemVO() {
        }

        public OrderItemVO(String skuCode, String productName, int quantity, BigDecimal unitPrice) {
            this.skuCode = skuCode;
            this.productName = productName;
            this.quantity = quantity;
            this.unitPrice = unitPrice;
            this.lineTotal = unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
        }

        public String getSkuCode() {
            return skuCode;
        }

        public void setSkuCode(String skuCode) {
            this.skuCode = skuCode;
        }

        public String getProductName() {
            return productName;
        }

        public void setProductName(String productName) {
            this.productName = productName;
        }

        public int getQuantity() {
            return quantity;
        }

        public void setQuantity(int quantity) {
            this.quantity = quantity;
        }

        public BigDecimal getUnitPrice() {
            return unitPrice;
        }

        public void setUnitPrice(BigDecimal unitPrice) {
            this.unitPrice = unitPrice;
        }

        public BigDecimal getLineTotal() {
            return lineTotal;
        }

        public void setLineTotal(BigDecimal lineTotal) {
            this.lineTotal = lineTotal;
        }
    }

    @Schema(description = "订单完整履约快照")
    public static class OrderDetailVO {

        @Schema(description = "平台订单号", example = "ORD-20261209-8821")
        private String orderNo;

        @Schema(description = "订单当前履约状态", example = "PAID")
        private OrderStatus status;

        @Schema(description = "结算币种", example = "CNY")
        private CurrencyCode currency;

        @Schema(description = "商品原价小计", example = "1497.00")
        private BigDecimal subtotalAmount;

        @Schema(description = "优惠抵扣金额", example = "100.00")
        private BigDecimal discountAmount;

        @Schema(description = "最终实付金额", example = "1397.00")
        private BigDecimal payableAmount;

        @Schema(description = "关联幂等请求键", example = "8f14e45f-ceea-467a-a832-9c25b8431b19")
        private String idempotencyKey;

        @Schema(description = "订单购买商品明细")
        private List<OrderItemVO> items;

        @Schema(description = "订单收货地址")
        private ShippingAddressDTO shippingAddress;

        @Schema(description = "创建时间（ISO-8601）", example = "2026-12-09T20:00:00+08:00")
        private String createdAt;

        public OrderDetailVO() {
        }

        public OrderDetailVO(
                             String orderNo,
                             OrderStatus status,
                             CurrencyCode currency,
                             BigDecimal subtotalAmount,
                             BigDecimal discountAmount,
                             BigDecimal payableAmount,
                             String idempotencyKey,
                             List<OrderItemVO> items,
                             ShippingAddressDTO shippingAddress,
                             String createdAt) {
            this.orderNo = orderNo;
            this.status = status;
            this.currency = currency;
            this.subtotalAmount = subtotalAmount;
            this.discountAmount = discountAmount;
            this.payableAmount = payableAmount;
            this.idempotencyKey = idempotencyKey;
            this.items = items;
            this.shippingAddress = shippingAddress;
            this.createdAt = createdAt;
        }

        public String getOrderNo() {
            return orderNo;
        }

        public void setOrderNo(String orderNo) {
            this.orderNo = orderNo;
        }

        public OrderStatus getStatus() {
            return status;
        }

        public void setStatus(OrderStatus status) {
            this.status = status;
        }

        public CurrencyCode getCurrency() {
            return currency;
        }

        public void setCurrency(CurrencyCode currency) {
            this.currency = currency;
        }

        public BigDecimal getSubtotalAmount() {
            return subtotalAmount;
        }

        public void setSubtotalAmount(BigDecimal subtotalAmount) {
            this.subtotalAmount = subtotalAmount;
        }

        public BigDecimal getDiscountAmount() {
            return discountAmount;
        }

        public void setDiscountAmount(BigDecimal discountAmount) {
            this.discountAmount = discountAmount;
        }

        public BigDecimal getPayableAmount() {
            return payableAmount;
        }

        public void setPayableAmount(BigDecimal payableAmount) {
            this.payableAmount = payableAmount;
        }

        public String getIdempotencyKey() {
            return idempotencyKey;
        }

        public void setIdempotencyKey(String idempotencyKey) {
            this.idempotencyKey = idempotencyKey;
        }

        public List<OrderItemVO> getItems() {
            return items;
        }

        public void setItems(List<OrderItemVO> items) {
            this.items = items;
        }

        public ShippingAddressDTO getShippingAddress() {
            return shippingAddress;
        }

        public void setShippingAddress(ShippingAddressDTO shippingAddress) {
            this.shippingAddress = shippingAddress;
        }

        public String getCreatedAt() {
            return createdAt;
        }

        public void setCreatedAt(String createdAt) {
            this.createdAt = createdAt;
        }
    }

    @Schema(description = "商品类目树节点（自引用递归结构）")
    public static class CategoryTreeNodeVO {

        @Schema(description = "类目编码", example = "CAT-CLOUD")
        private String code;

        @Schema(description = "类目展示名称", example = "开发者与云服务")
        private String name;

        @Schema(description = "层级深度（根节点为 1）", example = "1")
        private int level;

        @Schema(description = "子类目节点列表")
        private List<CategoryTreeNodeVO> children;

        public CategoryTreeNodeVO() {
        }

        public CategoryTreeNodeVO(String code, String name, int level, List<CategoryTreeNodeVO> children) {
            this.code = code;
            this.name = name;
            this.level = level;
            this.children = children;
        }

        public String getCode() {
            return code;
        }

        public void setCode(String code) {
            this.code = code;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public int getLevel() {
            return level;
        }

        public void setLevel(int level) {
            this.level = level;
        }

        public List<CategoryTreeNodeVO> getChildren() {
            return children;
        }

        public void setChildren(List<CategoryTreeNodeVO> children) {
            this.children = children;
        }
    }
}
