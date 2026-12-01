import { useEffect, useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    ExternalLink,
    Eye,
    FileText,
    Minus,
    Package,
    Plus,
    Printer,
    ShoppingBag,
    Trash2,
    UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDate } from '@/lib/utils';
import type { Order, PaginatedData } from '@/types';

type CatalogProductOption = {
    id: number;
    name: string;
    sku: string;
    price: number;
    stock_quantity: number;
    image: string | null;
};

type CustomerOption = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    postal_code: string | null;
};

type ShippingDefaults = {
    inside_dhaka: number;
    outside_dhaka: number;
    free_shipping_min_amount: number;
};

type StoreInfo = {
    name: string;
    tagline: string;
    logo: string;
    primary_color: string;
};

type CustomOrderItemDraft = {
    key: string;
    product_id: number | null;
    product_name: string;
    product_image: string | null;
    price: number;
    quantity: number;
    max_stock: number | null;
};

type Props = {
    orders: PaginatedData<Order> | Order[];
    filters: {
        search?: string;
        status?: string;
        payment_status?: string;
    };
    products?: CatalogProductOption[];
    customers?: CustomerOption[];
    shippingDefaults?: ShippingDefaults;
    storeInfo?: StoreInfo;
};

export default function OrdersIndex({
    orders,
    filters = {},
    products = [],
    customers = [],
    shippingDefaults = { inside_dhaka: 70, outside_dhaka: 130, free_shipping_min_amount: 0 },
    storeInfo = { name: 'Classy Missy', tagline: "Women's Fashion & Lifestyle", logo: '/logo.svg', primary_color: '#171717' },
}: Props) {
    const page = usePage<{ flash?: { created_order_id?: number | null } }>();
    const prefix = '';

    const orderList = Array.isArray(orders) ? orders : (orders?.data || []);
    const totalOrders = Array.isArray(orders) ? orders.length : (orders?.total ?? 0);

    const [search, setSearch] = useState(filters.search || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || 'all');
    const [selectedPaymentStatus, setSelectedPaymentStatus] = useState(filters.payment_status || 'all');

    const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
    const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
    const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);

    // Custom Order Modal State
    const [createOpen, setCreateOpen] = useState(false);
    const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [deliveryArea, setDeliveryArea] = useState<'inside' | 'outside'>('inside');
    const [city, setCity] = useState('Dhaka');
    const [postalCode, setPostalCode] = useState('');
    const [shippingAddress, setShippingAddress] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
    const [paymentStatus, setPaymentStatus] = useState('unpaid');
    const [orderStatus, setOrderStatus] = useState('pending');
    const [shippingFee, setShippingFee] = useState<number>(shippingDefaults.inside_dhaka);
    const [discount, setDiscount] = useState<number>(0);
    const [notes, setNotes] = useState('');
    const [orderItems, setOrderItems] = useState<CustomOrderItemDraft[]>([]);
    const [submittingCustom, setSubmittingCustom] = useState(false);

    // Catalog & manual item picker states
    const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
    const [manualItemName, setManualItemName] = useState('');
    const [manualItemPrice, setManualItemPrice] = useState('');
    const [manualItemQty, setManualItemQty] = useState('1');

    const deleteForm = useForm({});

    // Auto-open generated invoice modal when redirected back after creating a custom order
    useEffect(() => {
        const createdOrderId = page.props.flash?.created_order_id;
        if (createdOrderId && orderList.length > 0) {
            const matched = orderList.find((o) => o.id === createdOrderId);
            if (matched) {
                setInvoiceOrder(matched);
            }
        }
    }, [page.props.flash?.created_order_id, orderList]);

    const resetCreateForm = () => {
        setSelectedCustomerId('');
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
        setDeliveryArea('inside');
        setCity('Dhaka');
        setPostalCode('');
        setShippingAddress('');
        setPaymentMethod('cash_on_delivery');
        setPaymentStatus('unpaid');
        setOrderStatus('pending');
        setShippingFee(shippingDefaults.inside_dhaka);
        setDiscount(0);
        setNotes('');
        setOrderItems([]);
        setSelectedCatalogId('');
        setManualItemName('');
        setManualItemPrice('');
        setManualItemQty('1');
    };

    const handleOpenCreateOrder = () => {
        resetCreateForm();
        setCreateOpen(true);
    };

    const handleCustomerSelect = (customerId: string) => {
        setSelectedCustomerId(customerId);
        if (!customerId) return;
        const found = customers.find((c) => String(c.id) === customerId);
        if (found) {
            setCustomerName(found.name || '');
            setCustomerPhone(found.phone || '');
            const isSynthetic = found.email?.endsWith('@order.classymissy.com');
            setCustomerEmail(isSynthetic ? '' : (found.email || ''));
            setCity(found.city || 'Dhaka');
            setPostalCode(found.postal_code || '');
            setShippingAddress(found.address || '');
        }
    };

    const handleDeliveryAreaChange = (area: 'inside' | 'outside') => {
        setDeliveryArea(area);
        if (area === 'inside') {
            setShippingFee(shippingDefaults.inside_dhaka);
            if (!city || city.toLowerCase() === 'outside dhaka') {
                setCity('Dhaka');
            }
        } else {
            setShippingFee(shippingDefaults.outside_dhaka);
            if (city.toLowerCase() === 'dhaka') {
                setCity('');
            }
        }
    };

    const handleAddCatalogProduct = () => {
        if (!selectedCatalogId) {
            toast.error('Please select a product from the list.');
            return;
        }
        const product = products.find((p) => String(p.id) === selectedCatalogId);
        if (!product) return;

        if (product.stock_quantity <= 0) {
            toast.error(`"${product.name}" is out of stock.`);
            return;
        }

        const existingIndex = orderItems.findIndex((i) => i.product_id === product.id);
        if (existingIndex >= 0) {
            const current = orderItems[existingIndex];
            if (current.quantity + 1 > product.stock_quantity) {
                toast.error(`Only ${product.stock_quantity} unit(s) available in stock.`);
                return;
            }
            const next = [...orderItems];
            next[existingIndex] = { ...current, quantity: current.quantity + 1 };
            setOrderItems(next);
        } else {
            setOrderItems((prev) => [
                ...prev,
                {
                    key: `cat-${product.id}-${Date.now()}`,
                    product_id: product.id,
                    product_name: product.name,
                    product_image: product.image,
                    price: product.price,
                    quantity: 1,
                    max_stock: product.stock_quantity,
                },
            ]);
        }
        setSelectedCatalogId('');
    };

    const handleAddManualItem = () => {
        const name = manualItemName.trim();
        const price = Number(manualItemPrice);
        const qty = Math.max(1, parseInt(manualItemQty || '1', 10));

        if (!name) {
            toast.error('Please enter custom item name.');
            return;
        }
        if (Number.isNaN(price) || price < 0) {
            toast.error('Please enter a valid item price.');
            return;
        }

        setOrderItems((prev) => [
            ...prev,
            {
                key: `custom-${Date.now()}-${Math.random()}`,
                product_id: null,
                product_name: name,
                product_image: null,
                price,
                quantity: qty,
                max_stock: null,
            },
        ]);
        setManualItemName('');
        setManualItemPrice('');
        setManualItemQty('1');
    };

    const updateDraftItem = (key: string, patch: Partial<CustomOrderItemDraft>) => {
        setOrderItems((prev) =>
            prev.map((item) => {
                if (item.key !== key) return item;
                const nextQty = patch.quantity !== undefined ? Math.max(1, patch.quantity) : item.quantity;
                if (item.max_stock !== null && nextQty > item.max_stock) {
                    toast.error(`Only ${item.max_stock} unit(s) available for "${item.product_name}".`);
                    return { ...item, ...patch, quantity: item.max_stock };
                }
                return { ...item, ...patch, quantity: nextQty };
            })
        );
    };

    const removeDraftItem = (key: string) => {
        setOrderItems((prev) => prev.filter((item) => item.key !== key));
    };

    const draftSubtotal = useMemo(
        () => orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
        [orderItems]
    );
    const draftTotal = Math.max(0, draftSubtotal - (Number(discount) || 0) + (Number(shippingFee) || 0));

    const handleSubmitCustomOrder = (e: React.FormEvent) => {
        e.preventDefault();

        if (!customerName.trim()) {
            toast.error('Customer name is required.');
            return;
        }
        if (!customerPhone.trim()) {
            toast.error('Customer phone number is required.');
            return;
        }
        if (!city.trim()) {
            toast.error('City / District is required.');
            return;
        }
        if (!shippingAddress.trim()) {
            toast.error('Shipping address is required.');
            return;
        }
        if (orderItems.length === 0) {
            toast.error('Please add at least one product or custom item to the order.');
            return;
        }

        setSubmittingCustom(true);

        router.post(
            `${prefix}/admin/orders`,
            {
                customer_name: customerName.trim(),
                customer_phone: customerPhone.trim(),
                customer_email: customerEmail.trim() || null,
                shipping_address: shippingAddress.trim(),
                city: city.trim(),
                postal_code: postalCode.trim() || null,
                payment_method: paymentMethod,
                payment_status: paymentStatus,
                status: orderStatus,
                shipping_fee: Number(shippingFee) || 0,
                discount: Number(discount) || 0,
                notes: notes.trim() || null,
                items: orderItems.map((item) => ({
                    product_id: item.product_id,
                    product_name: item.product_name,
                    product_image: item.product_image,
                    price: Number(item.price) || 0,
                    quantity: item.quantity,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmittingCustom(false);
                    setCreateOpen(false);
                    resetCreateForm();
                },
                onError: (errors) => {
                    setSubmittingCustom(false);
                    const firstError = Object.values(errors)[0];
                    if (firstError) {
                        toast.error(String(firstError));
                    } else {
                        toast.error('Failed to create custom order. Please check the fields.');
                    }
                },
            }
        );
    };

    const handleViewOrder = (order: Order) => {
        setViewingOrder(order);
        try {
            const csrfToken = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;
            fetch('/admin/notifications/mark-order-read', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    ...(csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {}),
                },
                body: JSON.stringify({ order_id: order.id, order_number: order.order_number }),
            }).catch(() => {});
        } catch {
            // Ignore background network error
        }
    };

    const handleFilterChange = (params: { search?: string; status?: string; payment_status?: string }) => {
        router.get(`${prefix}/admin/orders`, {
            search: params.search ?? search,
            status: params.status ?? selectedStatus,
            payment_status: params.payment_status ?? selectedPaymentStatus,
        }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleQuickStatusChange = (orderId: number, newStatus: string) => {
        router.patch(`${prefix}/admin/orders/${orderId}/status`, {
            status: newStatus,
        }, {
            preserveScroll: true,
        });
    };

    const handleQuickPaymentStatusChange = (orderId: number, newPaymentStatus: string) => {
        router.patch(`${prefix}/admin/orders/${orderId}/status`, {
            payment_status: newPaymentStatus,
        }, {
            preserveScroll: true,
        });
    };

    const handleDeleteSubmit = () => {
        if (!deletingOrder) return;
        deleteForm.delete(`${prefix}/admin/orders/${deletingOrder.id}`, {
            onSuccess: () => {
                setDeletingOrder(null);
            },
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'delivered':
                return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">Delivered</Badge>;
            case 'shipped':
                return <Badge className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300">Shipped</Badge>;
            case 'processing':
                return <Badge className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300">Processing</Badge>;
            case 'pending':
                return <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300">Pending</Badge>;
            case 'cancelled':
                return <Badge variant="destructive">Cancelled</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const getPaymentBadge = (status: string) => {
        switch (status) {
            case 'paid':
                return <Badge className="bg-emerald-100 text-emerald-800 text-[10px] dark:bg-emerald-950 dark:text-emerald-300">Paid</Badge>;
            case 'unpaid':
                return <Badge className="bg-amber-100 text-amber-800 text-[10px] dark:bg-amber-950 dark:text-amber-300">Unpaid</Badge>;
            case 'refunded':
                return <Badge variant="destructive" className="text-[10px]">Refunded</Badge>;
            default:
                return <Badge variant="outline" className="text-[10px]">{status}</Badge>;
        }
    };

    const columns = [
        'Order',
        'Customer & City',
        'Total & Method',
        'Payment',
        'Fulfillment',
        { header: 'Actions', className: 'text-right' },
    ];

    return (
        <>
            <Head title="Orders & Fulfillment" />

            <DataTable<Order>
                title="Orders & Dispatch"
                totalCount={totalOrders}
                countLabel="Total Orders"
                addButtonLabel="Create Custom Order"
                onAdd={handleOpenCreateOrder}
                search={search}
                onSearchChange={(val) => {
                    setSearch(val);
                    handleFilterChange({ search: val });
                }}
                searchPlaceholder="Search by order #, customer, or phone..."
                toolbarClassName="grid gap-3 sm:grid-cols-3"
                filters={
                    <>
                        <div>
                            <select
                                value={selectedStatus}
                                onChange={(e) => {
                                    setSelectedStatus(e.target.value);
                                    handleFilterChange({ status: e.target.value });
                                }}
                                className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 shadow-sm focus:border-primary focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                            >
                                <option value="all">All Fulfillment Statuses</option>
                                <option value="pending">Pending</option>
                                <option value="processing">Processing</option>
                                <option value="shipped">Shipped</option>
                                <option value="delivered">Delivered</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                        </div>

                        <div>
                            <select
                                value={selectedPaymentStatus}
                                onChange={(e) => {
                                    setSelectedPaymentStatus(e.target.value);
                                    handleFilterChange({ payment_status: e.target.value });
                                }}
                                className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 shadow-sm focus:border-primary focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                            >
                                <option value="all">All Payment Statuses</option>
                                <option value="paid">Paid</option>
                                <option value="unpaid">Unpaid</option>
                                <option value="refunded">Refunded</option>
                            </select>
                        </div>
                    </>
                }
                columns={columns}
                items={orderList}
                emptyMessage="No orders matching the specified filter criteria."
                paginationData={orders}
                renderRow={(o) => (
                    <tr key={o.id} className="hover:bg-neutral-50/70 transition-colors dark:hover:bg-neutral-800/40">
                        <td className="px-6 py-4">
                            <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                                #{o.order_number}
                            </div>
                            <div className="text-[11px] text-neutral-400">
                                {formatDate(o.placed_at, 'with-time')}
                            </div>
                        </td>
                        <td className="px-6 py-4">
                            <div className="font-medium text-neutral-800 dark:text-neutral-200">
                                {o.customer_name}
                            </div>
                            <div className="text-xs text-neutral-400">
                                {o.city} • {o.customer_phone || o.customer_email}
                            </div>
                        </td>
                        <td className="px-6 py-4">
                            <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                                ৳{Number(o.total_amount).toLocaleString()}
                            </div>
                            <div className="text-[11px] text-neutral-500 capitalize">
                                {o.payment_method.replace(/_/g, ' ')}
                            </div>
                        </td>
                        <td className="px-6 py-4">
                            <select
                                value={o.payment_status}
                                onChange={(e) => handleQuickPaymentStatusChange(o.id, e.target.value)}
                                className="rounded border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-800 shadow-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                            >
                                <option value="paid">Paid</option>
                                <option value="unpaid">Unpaid</option>
                                <option value="refunded">Refunded</option>
                            </select>
                        </td>
                        <td className="px-6 py-4">
                            <select
                                value={o.status}
                                onChange={(e) => handleQuickStatusChange(o.id, e.target.value)}
                                className="rounded border border-neutral-200 bg-white px-2 py-1 text-xs font-semibold text-neutral-800 shadow-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                            >
                                <option value="pending">Pending</option>
                                <option value="processing">Processing</option>
                                <option value="shipped">Shipped</option>
                                <option value="delivered">Delivered</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleViewOrder(o)}
                                    className="h-8 px-2.5 text-xs flex items-center gap-1"
                                >
                                    <Eye className="size-3" />
                                    <span>Details</span>
                                </Button>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setInvoiceOrder(o)}
                                    className="h-8 px-2.5 text-xs flex items-center gap-1 text-primary border-primary/30 hover:bg-primary/5"
                                >
                                    <FileText className="size-3" />
                                    <span>Invoice</span>
                                </Button>

                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setDeletingOrder(o)}
                                    className="h-8 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                                >
                                    <Trash2 className="size-3" />
                                </Button>
                            </div>
                        </td>
                    </tr>
                )}
            />

            {/* Create Custom Order Dialog */}
            <Dialog open={createOpen} onOpenChange={(open) => !open && setCreateOpen(false)}>
                <DialogContent className="w-[95vw] max-w-5xl sm:max-w-5xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-lg flex items-center gap-2">
                            <ShoppingBag className="size-5 text-primary" />
                            <span>Create Custom Order</span>
                        </DialogTitle>
                        <DialogDescription>
                            Create an order manually on behalf of a customer and automatically generate a printable invoice.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmitCustomOrder} className="space-y-5 pt-2 text-xs">
                        {/* Customer Information */}
                        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3.5 bg-neutral-50/50 dark:bg-neutral-900/30">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <span className="font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                                    <UserCheck className="size-3.5 text-primary" />
                                    <span>1. Customer &amp; Delivery Details</span>
                                </span>
                                {customers.length > 0 && (
                                    <select
                                        value={selectedCustomerId}
                                        onChange={(e) => handleCustomerSelect(e.target.value)}
                                        className="rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 max-w-xs"
                                    >
                                        <option value="">-- Quick-fill Existing Customer --</option>
                                        {customers.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name} {c.phone ? `(${c.phone})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Customer Name *</Label>
                                    <Input
                                        required
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        placeholder="Full name"
                                        className="text-xs h-9"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Phone Number *</Label>
                                    <Input
                                        required
                                        value={customerPhone}
                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                        placeholder="017XXXXXXXX"
                                        className="text-xs h-9"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Email (optional)</Label>
                                    <Input
                                        type="email"
                                        value={customerEmail}
                                        onChange={(e) => setCustomerEmail(e.target.value)}
                                        placeholder="customer@example.com"
                                        className="text-xs h-9"
                                    />
                                </div>
                            </div>

                            {/* Delivery Area Toggle */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Delivery Zone</Label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleDeliveryAreaChange('inside')}
                                            className={`px-2.5 py-2 rounded-md border text-xs font-semibold transition cursor-pointer ${
                                                deliveryArea === 'inside'
                                                    ? 'border-primary bg-primary/10 text-primary'
                                                    : 'border-neutral-200 bg-white text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300'
                                            }`}
                                        >
                                            Inside Dhaka (৳{shippingDefaults.inside_dhaka})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeliveryAreaChange('outside')}
                                            className={`px-2.5 py-2 rounded-md border text-xs font-semibold transition cursor-pointer ${
                                                deliveryArea === 'outside'
                                                    ? 'border-primary bg-primary/10 text-primary'
                                                    : 'border-neutral-200 bg-white text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300'
                                            }`}
                                        >
                                            Outside Dhaka (৳{shippingDefaults.outside_dhaka})
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">City / District *</Label>
                                    <Input
                                        required
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        placeholder="Dhaka"
                                        className="text-xs h-9"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Postal Code (optional)</Label>
                                    <Input
                                        value={postalCode}
                                        onChange={(e) => setPostalCode(e.target.value)}
                                        placeholder="1205"
                                        className="text-xs h-9"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Full Shipping Address *</Label>
                                <textarea
                                    required
                                    rows={2}
                                    value={shippingAddress}
                                    onChange={(e) => setShippingAddress(e.target.value)}
                                    placeholder="House, road, area, landmark..."
                                    className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs shadow-xs focus:border-primary focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                                />
                            </div>
                        </div>

                        {/* Items Section */}
                        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3.5">
                            <div className="font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                                <Package className="size-3.5 text-primary" />
                                <span>2. Order Items (Catalog &amp; Custom Items)</span>
                            </div>

                            {/* Add from Catalog */}
                            <div className="flex flex-col sm:flex-row gap-2">
                                <select
                                    value={selectedCatalogId}
                                    onChange={(e) => setSelectedCatalogId(e.target.value)}
                                    className="flex-1 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                                >
                                    <option value="">Select a catalog product...</option>
                                    {products.map((p) => (
                                        <option key={p.id} value={p.id} disabled={p.stock_quantity <= 0}>
                                            {p.name} — ৳{p.price} {p.stock_quantity <= 0 ? '(Out of Stock)' : `(Stock: ${p.stock_quantity})`}
                                        </option>
                                    ))}
                                </select>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleAddCatalogProduct}
                                    className="h-9 px-3 text-xs shrink-0"
                                >
                                    <Plus className="size-3.5 mr-1" />
                                    Add Product
                                </Button>
                            </div>

                            {/* Add Custom / Manual Item */}
                            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900/50 border border-dashed border-neutral-300 dark:border-neutral-700 space-y-2">
                                <div className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                                    Or add a custom item (not in catalog):
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px_80px_auto] gap-2">
                                    <Input
                                        value={manualItemName}
                                        onChange={(e) => setManualItemName(e.target.value)}
                                        placeholder="Custom item name"
                                        className="text-xs h-8 bg-white dark:bg-neutral-900"
                                    />
                                    <Input
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={manualItemPrice}
                                        onChange={(e) => setManualItemPrice(e.target.value)}
                                        placeholder="Price (৳)"
                                        className="text-xs h-8 bg-white dark:bg-neutral-900"
                                    />
                                    <Input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={manualItemQty}
                                        onChange={(e) => setManualItemQty(e.target.value)}
                                        placeholder="Qty"
                                        className="text-xs h-8 bg-white dark:bg-neutral-900"
                                    />
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        onClick={handleAddManualItem}
                                        className="h-8 px-3 text-xs"
                                    >
                                        <Plus className="size-3 mr-1" />
                                        Add Custom
                                    </Button>
                                </div>
                            </div>

                            {/* Added Items List */}
                            {orderItems.length === 0 ? (
                                <div className="py-6 text-center text-neutral-400 border border-neutral-200 dark:border-neutral-800 rounded-lg">
                                    No items added yet. Select a catalog product or add a custom item above.
                                </div>
                            ) : (
                                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
                                    {orderItems.map((item) => (
                                        <div key={item.key} className="p-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 bg-white dark:bg-neutral-950">
                                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                <div className="size-9 rounded border border-neutral-200 overflow-hidden bg-neutral-100 shrink-0 flex items-center justify-center">
                                                    {item.product_image ? (
                                                        <img src={item.product_image} alt="" className="size-full object-cover" />
                                                    ) : (
                                                        <Package className="size-4 text-neutral-400" />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                                                        {item.product_name}
                                                    </div>
                                                    <div className="text-[10px] text-neutral-500">
                                                        {item.product_id ? `Catalog Item` : `Custom Item`}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <div className="flex items-center gap-1">
                                                    <span className="text-neutral-400">৳</span>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="1"
                                                        value={item.price}
                                                        onChange={(e) => updateDraftItem(item.key, { price: Number(e.target.value) || 0 })}
                                                        className="w-20 h-7 text-xs px-2"
                                                    />
                                                </div>

                                                <div className="flex items-center border border-neutral-200 dark:border-neutral-700 rounded-md">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateDraftItem(item.key, { quantity: Math.max(1, item.quantity - 1) })}
                                                        className="px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                                    >
                                                        <Minus className="size-3" />
                                                    </button>
                                                    <span className="px-2 text-xs font-semibold min-w-6 text-center">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateDraftItem(item.key, { quantity: item.quantity + 1 })}
                                                        className="px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                                    >
                                                        <Plus className="size-3" />
                                                    </button>
                                                </div>

                                                <div className="w-20 text-right font-bold text-neutral-900 dark:text-neutral-100">
                                                    ৳{(item.price * item.quantity).toLocaleString()}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => removeDraftItem(item.key)}
                                                    className="p-1.5 text-red-500 hover:bg-red-50 rounded dark:hover:bg-red-950/40"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Payment, Pricing & Status */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
                                <div className="font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
                                    3. Payment &amp; Status
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="space-y-1">
                                        <Label className="text-xs font-semibold">Payment Method</Label>
                                        <select
                                            value={paymentMethod}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                            className="w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                                        >
                                            <option value="cash_on_delivery">Cash on Delivery</option>
                                            <option value="bkash">bKash</option>
                                            <option value="nagad">Nagad</option>
                                            <option value="card">Card</option>
                                            <option value="bank_transfer">Bank Transfer</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-xs font-semibold">Payment Status</Label>
                                        <select
                                            value={paymentStatus}
                                            onChange={(e) => setPaymentStatus(e.target.value)}
                                            className="w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                                        >
                                            <option value="unpaid">Unpaid</option>
                                            <option value="paid">Paid</option>
                                            <option value="refunded">Refunded</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Fulfillment Status</Label>
                                    <select
                                        value={orderStatus}
                                        onChange={(e) => setOrderStatus(e.target.value)}
                                        className="w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="processing">Processing</option>
                                        <option value="shipped">Shipped</option>
                                        <option value="delivered">Delivered</option>
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Order Notes (optional)</Label>
                                    <Input
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Special delivery instructions or note"
                                        className="text-xs h-9"
                                    />
                                </div>
                            </div>

                            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-neutral-50/50 dark:bg-neutral-900/30">
                                <div className="font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
                                    4. Billing Summary
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="space-y-1">
                                        <Label className="text-xs font-semibold">Shipping Fee (৳)</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            step="1"
                                            value={shippingFee}
                                            onChange={(e) => setShippingFee(Number(e.target.value) || 0)}
                                            className="text-xs h-9 bg-white dark:bg-neutral-900"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-xs font-semibold">Discount (৳)</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            step="1"
                                            value={discount}
                                            onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                                            className="text-xs h-9 bg-white dark:bg-neutral-900"
                                        />
                                    </div>
                                </div>

                                <div className="pt-2 space-y-1.5 border-t border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300">
                                    <div className="flex justify-between">
                                        <span>Subtotal ({orderItems.reduce((s, i) => s + i.quantity, 0)} items)</span>
                                        <span className="font-semibold">৳{draftSubtotal.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Shipping Fee</span>
                                        <span className="font-semibold">৳{(Number(shippingFee) || 0).toLocaleString()}</span>
                                    </div>
                                    {(Number(discount) || 0) > 0 && (
                                        <div className="flex justify-between text-emerald-600">
                                            <span>Discount</span>
                                            <span>-৳{(Number(discount) || 0).toLocaleString()}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800 text-base font-bold text-neutral-900 dark:text-neutral-100">
                                        <span>Grand Total</span>
                                        <span className="text-primary">৳{draftTotal.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="pt-2 gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateOpen(false)}
                                disabled={submittingCustom}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={submittingCustom}
                                className="bg-primary hover:bg-[var(--primary-hover)] text-white"
                            >
                                {submittingCustom ? 'Creating Order...' : 'Create Order & Generate Invoice'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Order Details Dialog */}
            <Dialog open={!!viewingOrder} onOpenChange={(open) => !open && setViewingOrder(null)}>
                <DialogContent className="w-[95vw] max-w-2xl sm:max-w-2xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <DialogTitle className="text-lg">
                                Order #{viewingOrder?.order_number}
                            </DialogTitle>
                            {viewingOrder && getStatusBadge(viewingOrder.status)}
                        </div>
                        <DialogDescription>
                            Placed on {formatDate(viewingOrder?.placed_at, 'with-time')}
                        </DialogDescription>
                    </DialogHeader>

                    {viewingOrder && (
                        <div className="space-y-4 pt-2 text-xs">
                            {/* Customer & Shipping Info */}
                            <div className="rounded-lg border border-neutral-200 p-3.5 space-y-2 dark:border-neutral-800">
                                <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 uppercase tracking-wide">
                                    Customer &amp; Shipping Address
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2 text-neutral-600 dark:text-neutral-300">
                                    <div>
                                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">{viewingOrder.customer_name}</p>
                                        <p>{viewingOrder.customer_email}</p>
                                        <p>{viewingOrder.customer_phone}</p>
                                    </div>
                                    <div>
                                        <p className="font-medium text-neutral-800 dark:text-neutral-200">Delivery Address:</p>
                                        <p>{viewingOrder.shipping_address}</p>
                                        <p>{viewingOrder.city}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Order Items Table */}
                            <div className="rounded-lg border border-neutral-200 p-3.5 space-y-2 dark:border-neutral-800">
                                <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 uppercase tracking-wide">
                                    Purchased Items
                                </div>
                                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                    {viewingOrder.items?.map((item) => (
                                        <div key={item.id} className="py-2 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="size-9 rounded border border-neutral-200 overflow-hidden bg-neutral-100 flex items-center justify-center">
                                                    {item.product_image ? (
                                                        <img src={item.product_image} alt="" className="size-full object-cover" />
                                                    ) : (
                                                        <Package className="size-4 text-neutral-400" />
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                        {item.product_name}
                                                    </div>
                                                    <div className="text-[11px] text-neutral-400">
                                                        ৳{item.price} × {item.quantity}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                ৳{item.total.toLocaleString()}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Financial Summary */}
                            <div className="rounded-lg border border-neutral-200 p-3.5 space-y-1.5 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span>৳{viewingOrder.subtotal.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Shipping Delivery Fee</span>
                                    <span>৳{viewingOrder.shipping_fee.toLocaleString()}</span>
                                </div>
                                {viewingOrder.discount > 0 && (
                                    <div className="flex justify-between text-primary">
                                        <span>Promotion Discount</span>
                                        <span>-৳{viewingOrder.discount.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="flex justify-between pt-2 border-t border-neutral-100 font-bold text-sm text-neutral-900 dark:border-neutral-800 dark:text-neutral-100">
                                    <span>Total Amount</span>
                                    <span>৳{viewingOrder.total_amount.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="pt-2 gap-2">
                        {viewingOrder && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    const orderToInvoice = viewingOrder;
                                    setViewingOrder(null);
                                    setInvoiceOrder(orderToInvoice);
                                }}
                                className="text-primary border-primary/30 hover:bg-primary/5"
                            >
                                <FileText className="size-3.5 mr-1.5" />
                                View Invoice
                            </Button>
                        )}
                        <Button variant="outline" onClick={() => setViewingOrder(null)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Invoice Preview & Print Dialog */}
            <Dialog open={!!invoiceOrder} onOpenChange={(open) => !open && setInvoiceOrder(null)}>
                <DialogContent className="w-[95vw] max-w-4xl sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between pr-6">
                            <div>
                                <DialogTitle className="text-lg flex items-center gap-2">
                                    <FileText className="size-4 text-primary" />
                                    <span>Order Invoice #{invoiceOrder?.order_number}</span>
                                </DialogTitle>
                                <DialogDescription>
                                    Review, print, or save this invoice as a PDF document.
                                </DialogDescription>
                            </div>
                            {invoiceOrder && getPaymentBadge(invoiceOrder.payment_status)}
                        </div>
                    </DialogHeader>

                    {invoiceOrder && (
                        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden text-xs shadow-xs">
                            <div className="h-1.5 bg-primary w-full" />
                            <div className="p-5 space-y-5">
                                {/* Header */}
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                                    <div>
                                        {storeInfo.logo && (
                                            <img
                                                src={storeInfo.logo}
                                                alt={storeInfo.name}
                                                className="h-8 object-contain mb-1.5"
                                                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                            />
                                        )}
                                        <div className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                                            {storeInfo.name}
                                        </div>
                                        <div className="text-[11px] text-neutral-500">
                                            {storeInfo.tagline}
                                        </div>
                                    </div>
                                    <div className="sm:text-right">
                                        <div className="text-xl font-extrabold tracking-wider text-neutral-900 dark:text-neutral-100">
                                            INVOICE
                                        </div>
                                        <div className="font-bold text-primary mt-0.5">
                                            Order #{invoiceOrder.order_number}
                                        </div>
                                        <div className="text-[11px] text-neutral-500 mt-0.5">
                                            {formatDate(invoiceOrder.placed_at, 'with-time')}
                                        </div>
                                    </div>
                                </div>

                                {/* Bill To / Meta */}
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <div className="rounded-lg bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 p-3 space-y-1">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                            Bill To / Ship To
                                        </div>
                                        <div className="font-bold text-neutral-900 dark:text-neutral-100 text-sm">
                                            {invoiceOrder.customer_name}
                                        </div>
                                        {invoiceOrder.customer_phone && (
                                            <div className="text-neutral-600 dark:text-neutral-300">
                                                Phone: {invoiceOrder.customer_phone}
                                            </div>
                                        )}
                                        {invoiceOrder.customer_email && !invoiceOrder.customer_email.endsWith('@order.classymissy.com') && (
                                            <div className="text-neutral-600 dark:text-neutral-300">
                                                Email: {invoiceOrder.customer_email}
                                            </div>
                                        )}
                                        <div className="text-neutral-600 dark:text-neutral-300">
                                            {invoiceOrder.shipping_address}
                                        </div>
                                        <div className="text-neutral-600 dark:text-neutral-300">
                                            {invoiceOrder.city}
                                            {invoiceOrder.postal_code ? `, ${invoiceOrder.postal_code}` : ''}, {invoiceOrder.country || 'Bangladesh'}
                                        </div>
                                    </div>

                                    <div className="rounded-lg bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 p-3 space-y-1">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                            Order Details
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-neutral-500">Payment Method:</span>
                                            <span className="font-semibold capitalize text-neutral-900 dark:text-neutral-100">
                                                {invoiceOrder.payment_method.replace(/_/g, ' ')}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-neutral-500">Payment Status:</span>
                                            <span className="font-semibold capitalize text-neutral-900 dark:text-neutral-100">
                                                {invoiceOrder.payment_status}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-neutral-500">Order Status:</span>
                                            <span className="font-semibold capitalize text-neutral-900 dark:text-neutral-100">
                                                {invoiceOrder.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Items */}
                                <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
                                    <table className="w-full text-left">
                                        <thead className="bg-neutral-50 dark:bg-neutral-900 text-[10px] font-bold uppercase tracking-wider text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
                                            <tr>
                                                <th className="px-3 py-2">#</th>
                                                <th className="px-3 py-2">Item</th>
                                                <th className="px-3 py-2 text-right">Price</th>
                                                <th className="px-3 py-2 text-center">Qty</th>
                                                <th className="px-3 py-2 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                            {invoiceOrder.items?.map((item, idx) => (
                                                <tr key={item.id}>
                                                    <td className="px-3 py-2.5 text-neutral-500">{idx + 1}</td>
                                                    <td className="px-3 py-2.5 font-semibold text-neutral-900 dark:text-neutral-100">
                                                        {item.product_name}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right">৳{item.price.toLocaleString()}</td>
                                                    <td className="px-3 py-2.5 text-center">{item.quantity}</td>
                                                    <td className="px-3 py-2.5 text-right font-semibold text-neutral-900 dark:text-neutral-100">
                                                        ৳{item.total.toLocaleString()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Totals */}
                                <div className="flex flex-col sm:flex-row justify-between gap-4 items-start">
                                    {invoiceOrder.notes ? (
                                        <div className="rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 p-2.5 text-neutral-600 dark:text-neutral-400 flex-1 w-full">
                                            <div className="text-[10px] font-bold uppercase text-neutral-400 mb-0.5">Order Notes</div>
                                            <div>{invoiceOrder.notes}</div>
                                        </div>
                                    ) : (
                                        <div className="flex-1" />
                                    )}

                                    <div className="w-full sm:w-60 space-y-1.5">
                                        <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                                            <span>Subtotal</span>
                                            <span>৳{invoiceOrder.subtotal.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                                            <span>Shipping Fee</span>
                                            <span>৳{invoiceOrder.shipping_fee.toLocaleString()}</span>
                                        </div>
                                        {invoiceOrder.discount > 0 && (
                                            <div className="flex justify-between text-emerald-600 font-semibold">
                                                <span>Discount</span>
                                                <span>-৳{invoiceOrder.discount.toLocaleString()}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between items-center rounded-lg bg-neutral-900 dark:bg-neutral-800 text-white px-3 py-2 font-bold text-sm">
                                            <span>Total Amount</span>
                                            <span>৳{invoiceOrder.total_amount.toLocaleString()}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="pt-2 gap-2">
                        <Button variant="outline" onClick={() => setInvoiceOrder(null)}>
                            Close
                        </Button>
                        {invoiceOrder && (
                            <>
                                <a
                                    href={`/admin/orders/${invoiceOrder.id}/invoice`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 shadow-xs hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                                >
                                    <ExternalLink className="size-3.5" />
                                    Open Full Page
                                </a>
                                <a
                                    href={`/admin/orders/${invoiceOrder.id}/invoice?print=1`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[var(--primary-hover)]"
                                >
                                    <Printer className="size-3.5" />
                                    Print / Save PDF
                                </a>
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Order Dialog */}
            <Dialog open={!!deletingOrder} onOpenChange={(open) => !open && setDeletingOrder(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-red-600">Delete Order Record</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete order <strong>#{deletingOrder?.order_number}</strong>?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="pt-3">
                        <Button variant="outline" onClick={() => setDeletingOrder(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteSubmit}
                            disabled={deleteForm.processing}
                        >
                            {deleteForm.processing ? 'Deleting...' : 'Confirm Delete'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

OrdersIndex.layout = () => ({
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: '/dashboard',
        },
        {
            title: 'Orders',
            href: '/admin/orders',
        },
    ],
});
