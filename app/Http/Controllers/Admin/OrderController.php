<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Order::with(['items', 'customer']);

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_email', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('payment_status') && $request->input('payment_status') !== 'all') {
            $query->where('payment_status', $request->input('payment_status'));
        }

        $orders = $query->latest('placed_at')
            ->latest('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn ($order) => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->customer_name,
                'customer_email' => $order->customer_email,
                'customer_phone' => $order->customer_phone,
                'shipping_address' => $order->shipping_address,
                'city' => $order->city,
                'postal_code' => $order->postal_code,
                'country' => $order->country ?: 'Bangladesh',
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'payment_method' => $order->payment_method,
                'subtotal' => (float) $order->subtotal,
                'shipping_fee' => (float) $order->shipping_fee,
                'discount' => (float) $order->discount,
                'total_amount' => (float) $order->total_amount,
                'notes' => $order->notes,
                'placed_at' => $order->placed_at ? $order->placed_at->format('M d, Y h:i A') : $order->created_at->format('M d, Y'),
                'items' => $order->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product_name,
                    'product_image' => $item->product_image,
                    'price' => (float) $item->price,
                    'quantity' => $item->quantity,
                    'total' => (float) $item->total,
                ]),
            ]);

        $products = Product::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'sku', 'price', 'stock_quantity', 'image'])
            ->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'sku' => $p->sku,
                'price' => (float) $p->price,
                'stock_quantity' => (int) $p->stock_quantity,
                'image' => $p->image,
            ]);

        $customers = Customer::orderBy('name')
            ->limit(100)
            ->get(['id', 'name', 'email', 'phone', 'address', 'city', 'postal_code']);

        return Inertia::render('admin/orders/index', [
            'orders' => $orders,
            'filters' => $request->only(['search', 'status', 'payment_status']),
            'products' => $products,
            'customers' => $customers,
            'shippingDefaults' => [
                'inside_dhaka' => (float) Setting::get('shipping_inside_dhaka', 70),
                'outside_dhaka' => (float) Setting::get('shipping_outside_dhaka', 130),
                'free_shipping_min_amount' => (float) Setting::get('free_shipping_min_amount', 0),
            ],
            'storeInfo' => [
                'name' => Setting::get('site_title') ?: Setting::get('admin_title', 'Classy Missy'),
                'tagline' => Setting::get('site_tagline', "Women's Fashion & Lifestyle"),
                'logo' => Setting::get('frontend_logo') ?: Setting::get('admin_logo', '/logo.svg'),
                'primary_color' => Setting::get('primary_color', '#171717'),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'max:150'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:150'],
            'shipping_address' => ['required', 'string', 'max:500'],
            'city' => ['required', 'string', 'max:100'],
            'postal_code' => ['nullable', 'string', 'max:20'],
            'payment_method' => ['required', 'string', 'in:cash_on_delivery,bkash,nagad,card,bank_transfer'],
            'payment_status' => ['required', 'string', 'in:unpaid,paid,refunded'],
            'status' => ['required', 'string', 'in:pending,processing,shipped,delivered,cancelled'],
            'shipping_fee' => ['required', 'numeric', 'min:0'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'integer', 'exists:products,id'],
            'items.*.product_name' => ['required', 'string', 'max:255'],
            'items.*.product_image' => ['nullable', 'string'],
            'items.*.price' => ['required', 'numeric', 'min:0'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        $order = DB::transaction(function () use ($validated) {
            $customerName = trim($validated['customer_name']);
            $customerPhone = trim($validated['customer_phone']);
            $cleanPhone = preg_replace('/\D/', '', $customerPhone) ?: '01700000000';
            $rawEmail = trim((string) ($validated['customer_email'] ?? ''));
            $customerEmail = $rawEmail !== ''
                ? strtolower($rawEmail)
                : "guest_{$cleanPhone}@order.classymissy.com";
            $shippingAddress = trim($validated['shipping_address']);
            $city = trim($validated['city']);
            $postalCode = $validated['postal_code'] ?? null;

            // Find or create customer
            $customer = Customer::where('email', $customerEmail)->first();
            if (! $customer && $customerPhone) {
                $customer = Customer::where('phone', $customerPhone)->first();
            }

            if (! $customer) {
                // Ensure unique synthetic email if guest phone collision happens
                if ($rawEmail === '' && Customer::where('email', $customerEmail)->exists()) {
                    $customerEmail = "guest_{$cleanPhone}_" . time() . '@order.classymissy.com';
                }

                $customer = Customer::create([
                    'name' => $customerName,
                    'email' => $customerEmail,
                    'phone' => $customerPhone,
                    'address' => $shippingAddress,
                    'city' => $city,
                    'postal_code' => $postalCode,
                    'status' => 'active',
                ]);
            } else {
                $customer->update([
                    'name' => $customerName,
                    'phone' => $customerPhone ?: $customer->phone,
                    'address' => $shippingAddress ?: $customer->address,
                    'city' => $city ?: $customer->city,
                ]);
            }

            // Aggregate quantities per catalog product to verify stock accurately
            $requestedQtyByProduct = [];
            foreach ($validated['items'] as $item) {
                if (! empty($item['product_id'])) {
                    $pid = (int) $item['product_id'];
                    $requestedQtyByProduct[$pid] = ($requestedQtyByProduct[$pid] ?? 0) + (int) $item['quantity'];
                }
            }

            foreach ($requestedQtyByProduct as $pid => $totalQty) {
                $product = Product::lockForUpdate()->find($pid);
                if ($product && $product->stock_quantity < $totalQty) {
                    throw ValidationException::withMessages([
                        'items' => "Insufficient stock for '{$product->name}'. Only {$product->stock_quantity} unit(s) available.",
                    ]);
                }
            }

            $subtotal = 0;
            $itemsData = [];

            foreach ($validated['items'] as $item) {
                $product = ! empty($item['product_id']) ? Product::find($item['product_id']) : null;
                $price = (float) $item['price'];
                $qty = (int) $item['quantity'];
                $lineTotal = $price * $qty;
                $subtotal += $lineTotal;

                $itemsData[] = [
                    'product_id' => $product?->id,
                    'product_name' => trim($item['product_name']),
                    'product_image' => $product?->image ?? ($item['product_image'] ?? null),
                    'price' => $price,
                    'quantity' => $qty,
                    'total' => $lineTotal,
                ];

                if ($product) {
                    $product->decrement('stock_quantity', $qty);
                }
            }

            $shippingFee = (float) $validated['shipping_fee'];
            $discount = (float) ($validated['discount'] ?? 0);
            $totalAmount = max(0, $subtotal - $discount + $shippingFee);

            $order = Order::create([
                'order_number' => Order::generateNextOrderNumber(),
                'customer_id' => $customer->id,
                'customer_name' => $customerName,
                'customer_email' => $customer->email,
                'customer_phone' => $customerPhone,
                'shipping_address' => $shippingAddress,
                'city' => $city,
                'postal_code' => $postalCode,
                'country' => 'Bangladesh',
                'status' => $validated['status'],
                'payment_status' => $validated['payment_status'],
                'payment_method' => $validated['payment_method'],
                'subtotal' => $subtotal,
                'shipping_fee' => $shippingFee,
                'discount' => $discount,
                'total_amount' => $totalAmount,
                'notes' => $validated['notes'] ?? null,
                'placed_at' => now(),
            ]);

            foreach ($itemsData as $iData) {
                $iData['order_id'] = $order->id;
                OrderItem::create($iData);
            }

            $customer->increment('total_orders');
            $customer->increment('total_spent', $totalAmount);

            return $order;
        });

        return back()
            ->with('success', "Custom order #{$order->order_number} created successfully!")
            ->with('created_order_id', $order->id);
    }

    public function invoice(Order $order): View
    {
        $order->load(['items', 'customer']);

        $storeInfo = [
            'name' => Setting::get('site_title') ?: Setting::get('admin_title', 'Classy Missy'),
            'tagline' => Setting::get('site_tagline', "Women's Fashion & Lifestyle"),
            'logo' => Setting::get('frontend_logo') ?: Setting::get('admin_logo', '/logo.svg'),
            'primary_color' => Setting::get('primary_color', '#FF7900'),
        ];

        return view('admin.orders.invoice', [
            'order' => $order,
            'storeInfo' => $storeInfo,
        ]);
    }

    public function updateStatus(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['nullable', 'string', 'in:pending,processing,shipped,delivered,cancelled'],
            'payment_status' => ['nullable', 'string', 'in:unpaid,paid,refunded'],
        ]);

        $order->update(array_filter($validated));

        return back()->with('success', "Order #{$order->order_number} status updated.");
    }

    public function destroy(Order $order): RedirectResponse
    {
        $order->items()->delete();
        $order->delete();

        return back()->with('success', "Order #{$order->order_number} deleted successfully.");
    }
}
