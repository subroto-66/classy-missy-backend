<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_number',
        'customer_id',
        'customer_name',
        'customer_email',
        'customer_phone',
        'shipping_address',
        'city',
        'postal_code',
        'country',
        'status',
        'payment_status',
        'payment_method',
        'subtotal',
        'shipping_fee',
        'discount',
        'total_amount',
        'notes',
        'placed_at',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'decimal:2',
            'shipping_fee' => 'decimal:2',
            'discount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'placed_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * Generate sequential order number starting from 001 (without CM- prefix).
     */
    public static function generateNextOrderNumber(): string
    {
        $maxNum = 0;
        $orders = static::pluck('order_number');
        foreach ($orders as $num) {
            if (preg_match('/^(?:CM-)?0*(\d+)$/', (string) $num, $matches)) {
                $n = (int) $matches[1];
                if ($n > $maxNum && $n < 100000) {
                    $maxNum = $n;
                }
            }
        }

        $nextNum = $maxNum + 1;
        $formatted = str_pad((string) $nextNum, 3, '0', STR_PAD_LEFT);

        while (static::where('order_number', $formatted)->exists()) {
            $nextNum++;
            $formatted = str_pad((string) $nextNum, 3, '0', STR_PAD_LEFT);
        }

        return $formatted;
    }

    protected static function booted(): void
    {
        static::creating(function ($order) {
            if (empty($order->order_number)) {
                $order->order_number = static::generateNextOrderNumber();
            }
        });
    }
}
