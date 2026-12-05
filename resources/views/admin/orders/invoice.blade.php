<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice #{{ $order->order_number }} - {{ $storeInfo['name'] }}</title>
    <style>
        :root {
            --accent: {{ $storeInfo['primary_color'] ?: '#FF7900' }};
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background: #f4f5f7;
            color: #1f2937;
            line-height: 1.5;
            padding: 24px 16px;
        }
        .action-bar {
            max-width: 820px;
            margin: 0 auto 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            background: #ffffff;
            border: 1px solid #e5e7eb;
            border-radius: 10px;
            padding: 12px 18px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }
        .action-bar-title {
            font-size: 14px;
            font-weight: 600;
            color: #111827;
        }
        .action-buttons {
            display: flex;
            gap: 8px;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 8px 14px;
            border-radius: 7px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            text-decoration: none;
            border: 1px solid transparent;
            transition: opacity 0.15s ease;
        }
        .btn:hover {
            opacity: 0.9;
        }
        .btn-primary {
            background: var(--accent);
            color: #ffffff;
        }
        .btn-outline {
            background: #ffffff;
            border-color: #d1d5db;
            color: #374151;
        }
        .invoice-sheet {
            max-width: 820px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 12px;
            border: 1px solid #e5e7eb;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
            overflow: hidden;
        }
        .top-bar {
            height: 6px;
            background: var(--accent);
        }
        .invoice-body {
            padding: 36px 40px;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 24px;
            padding-bottom: 24px;
            border-bottom: 1px solid #e5e7eb;
        }
        .brand-logo {
            max-height: 44px;
            max-width: 180px;
            object-fit: contain;
            margin-bottom: 8px;
        }
        .brand-name {
            font-size: 20px;
            font-weight: 700;
            color: #111827;
        }
        .brand-tagline {
            font-size: 12px;
            color: #6b7280;
            margin-top: 2px;
        }
        .invoice-meta {
            text-align: right;
        }
        .invoice-label {
            font-size: 28px;
            font-weight: 800;
            letter-spacing: 0.06em;
            color: #111827;
            line-height: 1.1;
        }
        .invoice-number {
            margin-top: 6px;
            font-size: 14px;
            font-weight: 700;
            color: var(--accent);
        }
        .invoice-date {
            margin-top: 4px;
            font-size: 12px;
            color: #6b7280;
        }
        .status-pills {
            margin-top: 10px;
            display: inline-flex;
            gap: 6px;
            justify-content: flex-end;
        }
        .pill {
            display: inline-block;
            padding: 3px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        .pill-paid {
            background: #dcfce7;
            color: #166534;
        }
        .pill-unpaid {
            background: #fef3c7;
            color: #92400e;
        }
        .pill-refunded {
            background: #fee2e2;
            color: #991b1b;
        }
        .pill-status {
            background: #f3f4f6;
            color: #374151;
        }
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin-top: 24px;
            margin-bottom: 28px;
        }
        .info-box {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 14px 16px;
        }
        .info-heading {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #6b7280;
            margin-bottom: 6px;
        }
        .info-title {
            font-size: 14px;
            font-weight: 700;
            color: #111827;
            margin-bottom: 4px;
        }
        .info-line {
            font-size: 12.5px;
            color: #4b5563;
            margin-bottom: 2px;
        }
        table.items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 24px;
        }
        table.items-table thead th {
            background: #f9fafb;
            border-top: 1px solid #e5e7eb;
            border-bottom: 1px solid #e5e7eb;
            padding: 10px 12px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #4b5563;
            text-align: left;
        }
        table.items-table thead th.num,
        table.items-table tbody td.num {
            text-align: right;
        }
        table.items-table thead th.center,
        table.items-table tbody td.center {
            text-align: center;
        }
        table.items-table tbody td {
            padding: 12px;
            border-bottom: 1px solid #f3f4f6;
            font-size: 13px;
            color: #1f2937;
            vertical-align: middle;
        }
        .item-name {
            font-weight: 600;
            color: #111827;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 24px;
        }
        .notes-box {
            flex: 1;
            background: #f9fafb;
            border: 1px dashed #d1d5db;
            border-radius: 8px;
            padding: 12px 14px;
            font-size: 12px;
            color: #4b5563;
        }
        .totals-box {
            width: 290px;
            margin-left: auto;
        }
        .total-line {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            font-size: 13px;
            color: #4b5563;
        }
        .total-line.discount {
            color: #059669;
            font-weight: 600;
        }
        .grand-total {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 8px;
            padding: 12px 14px;
            border-radius: 8px;
            background: #111827;
            color: #ffffff;
            font-size: 15px;
            font-weight: 700;
        }
        .footer {
            margin-top: 36px;
            padding-top: 18px;
            border-top: 1px solid #e5e7eb;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11.5px;
            color: #6b7280;
        }
        @media print {
            body {
                background: #ffffff;
                padding: 0;
            }
            .action-bar {
                display: none !important;
            }
            .invoice-sheet {
                border: none;
                box-shadow: none;
                border-radius: 0;
                max-width: 100%;
            }
            .invoice-body {
                padding: 20px 24px;
            }
            .grand-total {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .top-bar, .pill, .info-box, table.items-table thead th {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
        }
    </style>
</head>
<body>
    <div class="action-bar">
        <div class="action-bar-title">
            Invoice #{{ $order->order_number }} &middot; {{ $order->customer_name }}
        </div>
        <div class="action-buttons">
            <a href="{{ route('admin.orders.index') }}" class="btn btn-outline">
                &larr; Back to Orders
            </a>
            <button type="button" onclick="window.print()" class="btn btn-primary">
                Print / Save PDF
            </button>
        </div>
    </div>

    <div class="invoice-sheet">
        <div class="top-bar"></div>
        <div class="invoice-body">
            <div class="header">
                <div>
                    @if (!empty($storeInfo['logo']))
                        <img src="{{ $storeInfo['logo'] }}" alt="{{ $storeInfo['name'] }}" class="brand-logo" onerror="this.style.display='none'">
                    @endif
                    <div class="brand-name">{{ $storeInfo['name'] }}</div>
                    @if (!empty($storeInfo['tagline']))
                        <div class="brand-tagline">{{ $storeInfo['tagline'] }}</div>
                    @endif
                </div>

                <div class="invoice-meta">
                    <div class="invoice-label">INVOICE</div>
                    <div class="invoice-number">Order #{{ $order->order_number }}</div>
                    <div class="invoice-date">
                        Date: {{ ($order->placed_at ?: $order->created_at)->format('M d, Y h:i A') }}
                    </div>
                    <div class="status-pills">
                        @php
                            $payClass = match($order->payment_status) {
                                'paid' => 'pill-paid',
                                'refunded' => 'pill-refunded',
                                default => 'pill-unpaid',
                            };
                        @endphp
                        <span class="pill {{ $payClass }}">{{ strtoupper($order->payment_status) }}</span>
                        <span class="pill pill-status">{{ strtoupper($order->status) }}</span>
                    </div>
                </div>
            </div>

            <div class="info-grid">
                <div class="info-box">
                    <div class="info-heading">Bill To / Shipping Details</div>
                    <div class="info-title">{{ $order->customer_name }}</div>
                    @if ($order->customer_phone)
                        <div class="info-line">Phone: {{ $order->customer_phone }}</div>
                    @endif
                    @if ($order->customer_email && !str_ends_with($order->customer_email, '@order.classymissy.com'))
                        <div class="info-line">Email: {{ $order->customer_email }}</div>
                    @endif
                    <div class="info-line">{{ $order->shipping_address }}</div>
                    <div class="info-line">
                        {{ $order->city }}{{ $order->postal_code ? ', ' . $order->postal_code : '' }}, {{ $order->country ?: 'Bangladesh' }}
                    </div>
                </div>

                <div class="info-box">
                    <div class="info-heading">Order &amp; Payment Info</div>
                    <div class="info-title">Invoice #{{ $order->order_number }}</div>
                    <div class="info-line">
                        Payment Method: <strong>{{ ucwords(str_replace('_', ' ', $order->payment_method ?: 'cash_on_delivery')) }}</strong>
                    </div>
                    <div class="info-line">
                        Payment Status: <strong>{{ ucfirst($order->payment_status) }}</strong>
                    </div>
                    <div class="info-line">
                        Fulfillment Status: <strong>{{ ucfirst($order->status) }}</strong>
                    </div>
                    <div class="info-line">
                        Total Items: <strong>{{ $order->items->sum('quantity') }}</strong>
                    </div>
                </div>
            </div>

            <table class="items-table">
                <thead>
                    <tr>
                        <th style="width: 44px;">#</th>
                        <th>Item Description</th>
                        <th class="num" style="width: 120px;">Unit Price</th>
                        <th class="center" style="width: 80px;">Qty</th>
                        <th class="num" style="width: 130px;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($order->items as $idx => $item)
                        <tr>
                            <td>{{ $idx + 1 }}</td>
                            <td>
                                <div class="item-name">{{ $item->product_name }}</div>
                            </td>
                            <td class="num">৳{{ number_format((float) $item->price, 2) }}</td>
                            <td class="center">{{ $item->quantity }}</td>
                            <td class="num" style="font-weight: 600;">৳{{ number_format((float) $item->total, 2) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>

            <div class="summary-row">
                @if ($order->notes)
                    <div class="notes-box">
                        <div class="info-heading" style="margin-bottom: 4px;">Order Notes</div>
                        <div>{{ $order->notes }}</div>
                    </div>
                @else
                    <div style="flex: 1;"></div>
                @endif

                <div class="totals-box">
                    <div class="total-line">
                        <span>Subtotal</span>
                        <span>৳{{ number_format((float) $order->subtotal, 2) }}</span>
                    </div>
                    <div class="total-line">
                        <span>Shipping Fee</span>
                        <span>৳{{ number_format((float) $order->shipping_fee, 2) }}</span>
                    </div>
                    @if ((float) $order->discount > 0)
                        <div class="total-line discount">
                            <span>Discount</span>
                            <span>-৳{{ number_format((float) $order->discount, 2) }}</span>
                        </div>
                    @endif
                    <div class="grand-total">
                        <span>Total Amount</span>
                        <span>৳{{ number_format((float) $order->total_amount, 2) }}</span>
                    </div>
                </div>
            </div>

            <div class="footer">
                <div>Thank you for shopping with {{ $storeInfo['name'] }}!</div>
                <div>Generated on {{ now()->format('M d, Y h:i A') }}</div>
            </div>
        </div>
    </div>

    @if (request()->boolean('print'))
        <script>
            window.addEventListener('load', function () {
                setTimeout(function () { window.print(); }, 250);
            });
        </script>
    @endif
</body>
</html>
