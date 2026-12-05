import { useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertCircle,
    AlertTriangle,
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    Calendar,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    CreditCard,
    DollarSign,
    Download,
    ExternalLink,
    Eye,
    Layers,
    MapPin,
    MoreVertical,
    Package,
    Plus,
    RefreshCw,
    Search,
    Shield,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    TrendingUp,
    Truck,
    UserCheck,
    Users,
    Wallet,
    XCircle,
} from 'lucide-react';
import { ThemeColorPicker } from '@/components/theme-color-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { Order, Product } from '@/types';

type Stats = {
    totalRevenue: number;
    revenueGrowth: string;
    totalOrders: number;
    todayOrders?: number;
    totalOrdersValue?: number;
    ordersGrowth: string;
    aov: number;
    aovGrowth: string;
    totalProducts: number;
    totalCustomers: number;
    customersGrowth: string;
    fulfillmentRate: number;
    lowStockCount: number;
    ordersStatus: {
        pending: number;
        processing: number;
        shipped: number;
        delivered: number;
        cancelled: number;
    };
    paymentStatus?: {
        paid: number;
        unpaid: number;
        refunded: number;
    };
};

type SalesDay = {
    date: string;
    shortDay: string;
    revenue: number;
    orders: number;
    aov: number;
};

type CategoryStat = {
    id: number;
    name: string;
    slug: string;
    products_count: number;
    share_percentage: number;
    revenue: number;
};

type ActivityItem = {
    id: number;
    type: 'order' | 'stock' | 'payment' | 'customer';
    title: string;
    description: string;
    time: string;
    amount: string;
};

type OrderOverviewData = {
    totalOrders: number;
    totalOrdersValue: number;
    fulfillmentRate: number;
    ordersStatus: {
        pending: number;
        processing: number;
        shipped: number;
        delivered: number;
        cancelled: number;
    };
    paymentStatus: {
        paid: number;
        unpaid: number;
        refunded: number;
    };
    filter: {
        period: 'all' | '1d' | '7d' | '15d' | '30d' | 'custom';
        start_date: string;
        end_date: string;
        label: string;
    };
};

type Props = {
    stats: Stats;
    orderOverview?: OrderOverviewData;
    recentOrders: Order[];
    topProducts: Array<Product & { units_sold?: number; brand_name?: string; category_name?: string }>;
    lowStockProducts: Product[];
    categoriesStats: CategoryStat[];
    salesTrend: SalesDay[];
    recentActivity: ActivityItem[];
};

export default function VuexyAdminDashboard({
    stats,
    orderOverview,
    recentOrders = [],
    topProducts = [],
    lowStockProducts = [],
    categoriesStats = [],
    salesTrend = [],
    recentActivity = [],
}: Props) {
    const page = usePage();
    const prefix = '';

    const activeOverview: OrderOverviewData = orderOverview ?? {
        totalOrders: stats.totalOrders,
        totalOrdersValue: stats.totalOrdersValue ?? stats.totalRevenue,
        fulfillmentRate: stats.fulfillmentRate,
        ordersStatus: stats.ordersStatus,
        paymentStatus: stats.paymentStatus ?? { paid: 0, unpaid: 0, refunded: 0 },
        filter: { period: '1d', start_date: '', end_date: '', label: 'Today (1 Day)' },
    };

    const [selectedPeriod, setSelectedPeriod] = useState<'all' | '1d' | '7d' | '15d' | '30d' | 'custom'>(
        activeOverview.filter.period || '1d'
    );
    const [customStartDate, setCustomStartDate] = useState(activeOverview.filter.start_date || '');
    const [customEndDate, setCustomEndDate] = useState(activeOverview.filter.end_date || '');

    const applyOverviewFilter = (
        nextPeriod: 'all' | '1d' | '7d' | '15d' | '30d' | 'custom',
        start = customStartDate,
        end = customEndDate
    ) => {
        setSelectedPeriod(nextPeriod);
        if (nextPeriod === 'custom') {
            if (!start && !end) return;
        }
        router.get(
            `${prefix}/dashboard`,
            nextPeriod === 'custom'
                ? { period: 'custom', start_date: start, end_date: end }
                : nextPeriod === '1d'
                    ? {}
                    : { period: nextPeriod },
            {
                preserveState: true,
                preserveScroll: true,
                only: ['orderOverview'],
            }
        );
    };

    const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>('revenue');
    const [selectedYear, setSelectedYear] = useState('2026');
    const [orderStatusTab, setOrderStatusTab] = useState<'all' | 'pending' | 'processing' | 'delivered'>('all');
    const [hoveredPoint, setHoveredPoint] = useState<SalesDay | null>(null);
    const [inspectingOrder, setInspectingOrder] = useState<Order | null>(null);

    const filteredOrders = useMemo(() => {
        if (orderStatusTab === 'all') return recentOrders;
        return recentOrders.filter((o) => o.status === orderStatusTab);
    }, [recentOrders, orderStatusTab]);

    const maxRevenue = Math.max(...salesTrend.map((d) => d.revenue), 1000);
    const maxOrders = Math.max(...salesTrend.map((d) => d.orders), 1);
    const totalTrendRevenue = salesTrend.reduce((sum, d) => sum + d.revenue, 0);

    const getVuexyStatusBadge = (status: string) => {
        switch (status) {
            case 'delivered':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#28c76f]/10 px-2.5 py-1 text-xs font-semibold text-[#28c76f]">
                        <Check className="size-3 stroke-[3]" />
                        Delivered
                    </span>
                );
            case 'shipped':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#00bad1]/10 px-2.5 py-1 text-xs font-semibold text-[#00bad1]">
                        <Truck className="size-3" />
                        Shipped
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ff9f43]/10 px-2.5 py-1 text-xs font-semibold text-[#ff9f43]">
                        <Clock className="size-3" />
                        Processing
                    </span>
                );
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                        Pending
                    </span>
                );
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ff4c51]/10 px-2.5 py-1 text-xs font-semibold text-[#ff4c51]">
                        Cancelled
                    </span>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const handleQuickStatusChange = (orderId: number, newStatus: string) => {
        router.patch(`${prefix}/admin/orders/${orderId}/status`, {
            status: newStatus,
        }, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Vuexy eCommerce Dashboard - Classy Missy" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 bg-[#f8f7fa] dark:bg-[#25293c] min-h-[calc(100vh-4rem)]">

                {/* Row 1: Order Status Overview */}
                <Card className="border border-[#dbdade]/70 bg-white shadow-[0_2px_6px_0_rgba(47,43,61,0.08)] dark:border-[#434968] dark:bg-[#2f3349]">
                    <CardHeader className="flex flex-col gap-4 pb-4 border-b border-[#dbdade]/50 dark:border-[#434968]">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                            <div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <CardTitle className="text-base font-bold text-[#444050] dark:text-[#cfcde4]">
                                        Order Status Overview
                                    </CardTitle>
                                    <Badge variant="outline" className="text-[11px] font-semibold bg-primary/10 text-primary border-primary/20">
                                        {activeOverview.totalOrders} Orders ({activeOverview.filter.label})
                                    </Badge>
                                    {(stats.todayOrders ?? 0) > 0 && (
                                        <Badge className="text-[11px] bg-[#28c76f]/15 text-[#28c76f] border border-[#28c76f]/20 hover:bg-[#28c76f]/15">
                                            +{stats.todayOrders} Today
                                        </Badge>
                                    )}
                                </div>

                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                <div className="flex items-center gap-2 text-[11px] text-[#82808b] dark:text-[#a5a3ae] bg-[#f8f7fa] dark:bg-[#25293c] px-3 py-1.5 rounded-lg border border-[#dbdade]/60 dark:border-[#434968]">
                                    <span>
                                        Paid: <strong className="text-[#28c76f]">{activeOverview.paymentStatus.paid}</strong>
                                    </span>
                                    <span>•</span>
                                    <span>
                                        Unpaid: <strong className="text-[#ff9f43]">{activeOverview.paymentStatus.unpaid}</strong>
                                    </span>
                                    <span>•</span>
                                    <span>
                                        Value: <strong className="text-[#444050] dark:text-[#cfcde4]">৳{Number(activeOverview.totalOrdersValue).toLocaleString()}</strong>
                                    </span>
                                </div>

                                <Button
                                    asChild
                                    size="sm"
                                    className="bg-primary hover:bg-[var(--primary-hover)] text-white shadow-[0_2px_4px_rgba(var(--primary-rgb),0.4)] rounded-lg text-xs font-semibold h-8 px-3.5"
                                >
                                    <Link href={`${prefix}/admin/orders`}>
                                        Manage All Orders
                                        <ArrowRight className="size-3.5 ml-1" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        {/* Date Filter Bar: All, 1d, 7d, 15d, 30d, Custom */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
                            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#f8f7fa] dark:bg-[#25293c] border border-[#dbdade]/60 dark:border-[#434968] w-fit">
                                {[
                                    { id: '1d', label: 'Today (1 Day)' },
                                    { id: '7d', label: '7 Days' },
                                    { id: '15d', label: '15 Days' },
                                    { id: '30d', label: '30 Days' },
                                    { id: 'all', label: 'All Time' },
                                    { id: 'custom', label: 'Custom Date' },
                                ].map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => applyOverviewFilter(opt.id as typeof selectedPeriod)}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${selectedPeriod === opt.id
                                            ? 'bg-primary text-white shadow-xs'
                                            : 'text-[#5d596c] hover:text-primary dark:text-[#a5a3ae] dark:hover:text-white'
                                            }`}
                                    >
                                        {opt.id === 'custom' && <Calendar className="size-3" />}
                                        <span>{opt.label}</span>
                                    </button>
                                ))}
                            </div>

                            {selectedPeriod === 'custom' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        applyOverviewFilter('custom', customStartDate, customEndDate);
                                    }}
                                    className="flex flex-wrap items-center gap-2 text-xs"
                                >
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[#82808b] dark:text-[#a5a3ae] font-medium">From:</span>
                                        <input
                                            type="date"
                                            value={customStartDate}
                                            onChange={(e) => setCustomStartDate(e.target.value)}
                                            className="rounded-md border border-[#dbdade] bg-white px-2.5 py-1.5 text-xs text-[#444050] focus:border-primary focus:outline-none dark:border-[#434968] dark:bg-[#25293c] dark:text-[#cfcde4]"
                                        />
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[#82808b] dark:text-[#a5a3ae] font-medium">To:</span>
                                        <input
                                            type="date"
                                            value={customEndDate}
                                            onChange={(e) => setCustomEndDate(e.target.value)}
                                            className="rounded-md border border-[#dbdade] bg-white px-2.5 py-1.5 text-xs text-[#444050] focus:border-primary focus:outline-none dark:border-[#434968] dark:bg-[#25293c] dark:text-[#cfcde4]"
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        variant="outline"
                                        disabled={!customStartDate && !customEndDate}
                                        className="h-8 px-3 text-xs font-semibold border-primary/40 text-primary hover:bg-primary/5"
                                    >
                                        Apply Range
                                    </Button>
                                </form>
                            )}
                        </div>
                    </CardHeader>

                    <CardContent className="pt-5 pb-6 space-y-5">
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                            {[
                                {
                                    label: 'All Orders',
                                    count: activeOverview.totalOrders,
                                    sub: 'Total placed',
                                    href: `${prefix}/admin/orders`,
                                    icon: ShoppingCart,
                                    iconBg: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200',
                                    borderHover: 'hover:border-neutral-400/60',
                                },
                                {
                                    label: 'Pending',
                                    count: activeOverview.ordersStatus.pending,
                                    sub: 'Awaiting review',
                                    href: `${prefix}/admin/orders?status=pending`,
                                    icon: Clock,
                                    iconBg: 'bg-primary/10 text-primary',
                                    borderHover: 'hover:border-primary/50',
                                },
                                {
                                    label: 'Processing',
                                    count: activeOverview.ordersStatus.processing,
                                    sub: 'Packing items',
                                    href: `${prefix}/admin/orders?status=processing`,
                                    icon: Package,
                                    iconBg: 'bg-[#ff9f43]/15 text-[#ff9f43]',
                                    borderHover: 'hover:border-[#ff9f43]/50',
                                },
                                {
                                    label: 'Shipped',
                                    count: activeOverview.ordersStatus.shipped,
                                    sub: 'In transit',
                                    href: `${prefix}/admin/orders?status=shipped`,
                                    icon: Truck,
                                    iconBg: 'bg-[#00bad1]/15 text-[#00bad1]',
                                    borderHover: 'hover:border-[#00bad1]/50',
                                },
                                {
                                    label: 'Delivered',
                                    count: activeOverview.ordersStatus.delivered,
                                    sub: 'Completed',
                                    href: `${prefix}/admin/orders?status=delivered`,
                                    icon: CheckCircle2,
                                    iconBg: 'bg-[#28c76f]/15 text-[#28c76f]',
                                    borderHover: 'hover:border-[#28c76f]/50',
                                },
                                {
                                    label: 'Cancelled',
                                    count: activeOverview.ordersStatus.cancelled,
                                    sub: 'Voided orders',
                                    href: `${prefix}/admin/orders?status=cancelled`,
                                    icon: XCircle,
                                    iconBg: 'bg-[#ff4c51]/15 text-[#ff4c51]',
                                    borderHover: 'hover:border-[#ff4c51]/50',
                                },
                            ].map((item) => {
                                const Icon = item.icon;
                                const pct = activeOverview.totalOrders > 0 ? Math.round((item.count / activeOverview.totalOrders) * 100) : 0;
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className={`group rounded-xl border border-[#dbdade]/60 dark:border-[#434968] bg-[#f8f7fa]/60 dark:bg-[#25293c]/60 p-4 transition-all hover:bg-white dark:hover:bg-[#2f3349] hover:shadow-sm ${item.borderHover}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className={`flex size-10 items-center justify-center rounded-xl ${item.iconBg}`}>
                                                <Icon className="size-5" />
                                            </div>
                                            {item.label !== 'All Orders' && (
                                                <span className="text-[11px] font-semibold text-[#82808b] dark:text-[#a5a3ae]">
                                                    {pct}%
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-3">
                                            <div className="text-2xl font-extrabold text-[#444050] dark:text-[#cfcde4]">
                                                {item.count}
                                            </div>
                                            <div className="text-xs font-semibold text-[#444050] dark:text-[#cfcde4] mt-0.5 flex items-center justify-between">
                                                <span>{item.label}</span>
                                                <ArrowUpRight className="size-3.5 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-primary" />
                                            </div>
                                            <p className="text-[11px] text-[#82808b] dark:text-[#a5a3ae]">
                                                {item.sub}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>

                        {/* Fulfillment Progress Strip */}
                        <div className="space-y-2 pt-1">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[#444050] dark:text-[#cfcde4]">
                                    Order Pipeline Distribution
                                </span>
                                <span className="text-[#82808b] dark:text-[#a5a3ae]">
                                    Fulfillment Rate: <strong className="text-[#28c76f]">{activeOverview.fulfillmentRate}%</strong>
                                </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f1f0f5] dark:bg-[#25293c] flex">
                                {activeOverview.totalOrders > 0 && (
                                    <>
                                        <div
                                            title={`Pending: ${activeOverview.ordersStatus.pending}`}
                                            style={{ width: `${(activeOverview.ordersStatus.pending / activeOverview.totalOrders) * 100}%` }}
                                            className="bg-primary transition-all"
                                        />
                                        <div
                                            title={`Processing: ${activeOverview.ordersStatus.processing}`}
                                            style={{ width: `${(activeOverview.ordersStatus.processing / activeOverview.totalOrders) * 100}%` }}
                                            className="bg-[#ff9f43] transition-all"
                                        />
                                        <div
                                            title={`Shipped: ${activeOverview.ordersStatus.shipped}`}
                                            style={{ width: `${(activeOverview.ordersStatus.shipped / activeOverview.totalOrders) * 100}%` }}
                                            className="bg-[#00bad1] transition-all"
                                        />
                                        <div
                                            title={`Delivered: ${activeOverview.ordersStatus.delivered}`}
                                            style={{ width: `${(activeOverview.ordersStatus.delivered / activeOverview.totalOrders) * 100}%` }}
                                            className="bg-[#28c76f] transition-all"
                                        />
                                        <div
                                            title={`Cancelled: ${activeOverview.ordersStatus.cancelled}`}
                                            style={{ width: `${(activeOverview.ordersStatus.cancelled / activeOverview.totalOrders) * 100}%` }}
                                            className="bg-[#ff4c51] transition-all"
                                        />
                                    </>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Row 3: Vuexy Datatable for Orders */}
                <Card className="border border-[#dbdade]/70 bg-white shadow-[0_2px_6px_0_rgba(47,43,61,0.08)] dark:border-[#434968] dark:bg-[#2f3349]">
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#dbdade]/60 dark:border-[#434968] gap-3">
                        <div>
                            <div className="flex items-center gap-2">
                                <CardTitle className="text-base font-bold text-[#444050] dark:text-[#cfcde4]">
                                    Orders Management
                                </CardTitle>
                                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                                    {recentOrders.length} New
                                </span>
                            </div>
                            <CardDescription className="text-xs text-[#82808b] dark:text-[#a5a3ae] mt-0.5">
                                Real-time order dispatch and settlement stream
                            </CardDescription>
                        </div>

                        {/* Vuexy Filter Tabs */}
                        <div className="flex items-center rounded-lg border border-[#dbdade] bg-[#f8f7fa] p-0.5 text-xs dark:border-[#434968] dark:bg-[#25293c]">
                            <button
                                type="button"
                                onClick={() => setOrderStatusTab('all')}
                                className={`rounded-md px-3 py-1 font-semibold transition ${orderStatusTab === 'all'
                                    ? 'bg-primary text-white shadow-xs'
                                    : 'text-[#5d596c] hover:text-primary dark:text-[#cfcde4]'
                                    }`}
                            >
                                All ({recentOrders.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setOrderStatusTab('processing')}
                                className={`rounded-md px-3 py-1 font-semibold transition ${orderStatusTab === 'processing'
                                    ? 'bg-primary text-white shadow-xs'
                                    : 'text-[#5d596c] hover:text-primary dark:text-[#cfcde4]'
                                    }`}
                            >
                                Processing ({stats.ordersStatus.processing})
                            </button>
                            <button
                                type="button"
                                onClick={() => setOrderStatusTab('delivered')}
                                className={`rounded-md px-3 py-1 font-semibold transition ${orderStatusTab === 'delivered'
                                    ? 'bg-primary text-white shadow-xs'
                                    : 'text-[#5d596c] hover:text-primary dark:text-[#cfcde4]'
                                    }`}
                            >
                                Delivered ({stats.ordersStatus.delivered})
                            </button>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-[#dbdade]/60 bg-[#f8f7fa] text-xs font-semibold uppercase tracking-wider text-[#82808b] dark:border-[#434968] dark:bg-[#25293c] dark:text-[#a5a3ae]">
                                    <tr>
                                        <th className="px-6 py-3.5">Order #</th>
                                        <th className="px-6 py-3.5">Customer</th>
                                        <th className="px-6 py-3.5">Date</th>
                                        <th className="px-6 py-3.5">Payment</th>
                                        <th className="px-6 py-3.5">Fulfillment Status</th>
                                        <th className="px-6 py-3.5 text-right">Total Amount</th>
                                        <th className="px-6 py-3.5 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#dbdade]/50 dark:divide-[#434968]">
                                    {filteredOrders.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center text-sm text-[#82808b]">
                                                No records found matching current filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredOrders.map((order) => (
                                            <tr
                                                key={order.id}
                                                className="hover:bg-primary/5 transition-colors dark:hover:bg-[#353952]"
                                            >
                                                <td className="px-6 py-4 font-bold text-primary">
                                                    <span className="cursor-pointer hover:underline" onClick={() => setInspectingOrder(order)}>
                                                        {order.order_number}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
                                                            {order.customer_name.substring(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-[#444050] dark:text-[#cfcde4]">
                                                                {order.customer_name}
                                                            </div>
                                                            <div className="text-xs text-[#82808b] dark:text-[#a5a3ae]">
                                                                {order.city} • {order.items_count} item(s)
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-xs text-[#82808b] dark:text-[#a5a3ae]">
                                                    {order.placed_at}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${order.payment_status === 'paid'
                                                        ? 'bg-[#28c76f]/10 text-[#28c76f]'
                                                        : 'bg-[#ff9f43]/10 text-[#ff9f43]'
                                                        }`}>
                                                        {order.payment_status === 'paid' ? 'Paid' : 'Unpaid'}
                                                    </span>
                                                    <div className="text-[11px] text-[#a5a3ae] capitalize mt-0.5">
                                                        {order.payment_method.replace('_', ' ')}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <select
                                                        value={order.status}
                                                        onChange={(e) => handleQuickStatusChange(order.id, e.target.value)}
                                                        className="rounded-lg border border-[#dbdade] bg-white px-2.5 py-1 text-xs font-semibold text-[#444050] shadow-xs focus:border-primary focus:outline-none dark:border-[#434968] dark:bg-[#25293c] dark:text-[#cfcde4]"
                                                    >
                                                        <option value="pending">Pending</option>
                                                        <option value="processing">Processing</option>
                                                        <option value="shipped">Shipped</option>
                                                        <option value="delivered">Delivered</option>
                                                        <option value="cancelled">Cancelled</option>
                                                    </select>
                                                </td>
                                                <td className="px-6 py-4 text-right font-extrabold text-[#444050] dark:text-[#cfcde4]">
                                                    ৳{Number(order.total_amount).toLocaleString()}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setInspectingOrder(order)}
                                                        className="h-8 px-2.5 text-xs text-primary hover:bg-primary/10 font-semibold"
                                                    >
                                                        <Eye className="size-3.5 mr-1" />
                                                        <span>View</span>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                {/* Row 4: Popular Products (col-6) + Transactions & Store Activity (col-6) */}
                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Vuexy Popular Products (col-6) */}
                    <Card className="lg:col-span-6 border border-[#dbdade]/70 bg-white shadow-[0_2px_6px_0_rgba(47,43,61,0.08)] dark:border-[#434968] dark:bg-[#2f3349]">
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="text-base font-bold text-[#444050] dark:text-[#cfcde4]">
                                    Popular Skincare Products
                                </CardTitle>
                                <CardDescription className="text-xs text-[#82808b] dark:text-[#a5a3ae]">
                                    Top ranked by customer orders & rating
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild className="text-xs text-primary font-semibold">
                                <Link href={`${prefix}/admin/products`}>View All</Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {topProducts.map((p) => (
                                <div key={p.id} className="flex items-center gap-3.5 pb-2 border-b border-[#dbdade]/40 last:border-0 last:pb-0 dark:border-[#434968]">
                                    <div className="size-12 shrink-0 overflow-hidden rounded-xl border border-[#dbdade] bg-[#f8f7fa] dark:border-[#434968] dark:bg-[#25293c]">
                                        {p.image ? (
                                            <img src={p.image} alt={p.name} className="size-full object-cover" />
                                        ) : (
                                            <Package className="size-5 text-[#82808b] m-auto mt-3.5" />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                        <h4 className="truncate text-xs font-bold text-[#444050] dark:text-[#cfcde4]">
                                            {p.name}
                                        </h4>
                                        <div className="text-[11px] text-[#82808b] dark:text-[#a5a3ae]">
                                            {p.brand_name} • {p.stock_quantity} in stock
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs font-extrabold text-[#444050] dark:text-[#cfcde4]">
                                            ৳{Number(p.price).toLocaleString()}
                                        </div>
                                        <span className="text-[10px] text-[#28c76f] font-bold">
                                            {p.units_sold || 64} sold
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    {/* Vuexy Transactions & Operations Audit (col-6) */}
                    <Card className="lg:col-span-6 border border-[#dbdade]/70 bg-white shadow-[0_2px_6px_0_rgba(47,43,61,0.08)] dark:border-[#434968] dark:bg-[#2f3349]">
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="text-base font-bold text-[#444050] dark:text-[#cfcde4]">
                                    Transactions & Feed
                                </CardTitle>
                                <CardDescription className="text-xs text-[#82808b] dark:text-[#a5a3ae]">
                                    Live store settlement stream
                                </CardDescription>
                            </div>
                            <span className="size-2.5 rounded-full bg-[#28c76f] animate-ping" />
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {recentActivity.map((act) => (
                                <div key={act.id} className="flex items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-3">
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                            {act.type === 'order' && <ShoppingBag className="size-4" />}
                                            {act.type === 'stock' && <AlertTriangle className="size-4 text-[#ff9f43]" />}
                                            {act.type === 'payment' && <CreditCard className="size-4 text-[#28c76f]" />}
                                            {act.type === 'customer' && <UserCheck className="size-4 text-[#00bad1]" />}
                                        </div>
                                        <div>
                                            <div className="font-semibold text-[#444050] dark:text-[#cfcde4]">
                                                {act.title}
                                            </div>
                                            <div className="text-[11px] text-[#82808b] dark:text-[#a5a3ae]">
                                                {act.description}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-bold text-[#444050] dark:text-[#cfcde4]">
                                            {act.amount}
                                        </div>
                                        <div className="text-[10px] text-[#a5a3ae]">
                                            {act.time}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* Inspect Order Dialog Modal */}
                <Dialog open={!!inspectingOrder} onOpenChange={(open) => !open && setInspectingOrder(null)}>
                    <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto rounded-xl">
                        <DialogHeader>
                            <div className="flex items-center justify-between">
                                <DialogTitle className="text-lg font-bold text-[#444050] dark:text-[#cfcde4]">
                                    Order #{inspectingOrder?.order_number}
                                </DialogTitle>
                                {inspectingOrder && getVuexyStatusBadge(inspectingOrder.status)}
                            </div>
                            <DialogDescription className="text-xs text-[#82808b]">
                                Complete purchase invoice & dispatch manifest
                            </DialogDescription>
                        </DialogHeader>

                        {inspectingOrder && (
                            <div className="space-y-4 pt-2 text-xs">
                                <div className="rounded-xl border border-[#dbdade] p-3.5 space-y-2 dark:border-[#434968]">
                                    <div className="text-xs font-bold text-[#444050] dark:text-[#cfcde4] uppercase tracking-wide">
                                        Customer & Shipping Address
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2 text-[#5d596c] dark:text-[#cfcde4]">
                                        <div>
                                            <p className="font-bold text-[#444050] dark:text-white">{inspectingOrder.customer_name}</p>
                                            <p>{inspectingOrder.customer_email}</p>
                                            <p>{inspectingOrder.customer_phone}</p>
                                        </div>
                                        <div>
                                            <p className="font-semibold">Delivery Destination:</p>
                                            <p>{inspectingOrder.shipping_address}</p>
                                            <p>{inspectingOrder.city}, Bangladesh</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-xl border border-[#dbdade] p-3.5 space-y-2 dark:border-[#434968]">
                                    <div className="text-xs font-bold text-[#444050] dark:text-[#cfcde4] uppercase tracking-wide">
                                        Ordered Items
                                    </div>
                                    <div className="divide-y divide-[#dbdade]/40 dark:divide-[#434968]">
                                        {inspectingOrder.items?.map((item) => (
                                            <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="size-10 rounded-lg border border-[#dbdade] overflow-hidden bg-[#f8f7fa]">
                                                        {item.product_image ? (
                                                            <img src={item.product_image} alt="" className="size-full object-cover" />
                                                        ) : (
                                                            <Package className="size-5 m-auto mt-2 text-[#82808b]" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-[#444050] dark:text-[#cfcde4]">
                                                            {item.product_name}
                                                        </div>
                                                        <div className="text-[#82808b] text-[11px]">
                                                            ৳{item.price.toLocaleString()} × {item.quantity} qty
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="font-extrabold text-[#444050] dark:text-[#cfcde4]">
                                                    ৳{item.total.toLocaleString()}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="rounded-xl border border-[#dbdade] p-3.5 space-y-1.5 text-[#5d596c] dark:border-[#434968] dark:text-[#cfcde4]">
                                    <div className="flex justify-between">
                                        <span>Order Subtotal</span>
                                        <span className="font-medium text-[#444050] dark:text-white">৳{inspectingOrder.subtotal.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Courier Shipping Fee</span>
                                        <span className="font-medium text-[#444050] dark:text-white">৳{inspectingOrder.shipping_fee.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between pt-2 border-t border-[#dbdade] font-extrabold text-sm text-[#444050] dark:border-[#434968] dark:text-white">
                                        <span>Total Settled</span>
                                        <span className="text-primary">৳{inspectingOrder.total_amount.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <DialogFooter className="pt-2">
                            <Button
                                variant="outline"
                                onClick={() => setInspectingOrder(null)}
                                className="rounded-lg"
                            >
                                Close
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

VuexyAdminDashboard.layout = () => ({
    breadcrumbs: [
        {
            title: 'Dashboards',
            href: '/dashboard',
        },
        {
            title: 'eCommerce & Analytics',
            href: '/dashboard',
        },
    ],
});
