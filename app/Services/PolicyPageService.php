<?php

namespace App\Services;

use App\Models\Setting;

class PolicyPageService
{
    public const SLUG_RETURN_REFUND = 'return-refund-policy';
    public const SLUG_PRE_ORDER = 'pre-order-policy';

    /**
     * Get default structured content for a policy page.
     *
     * @return array<string, mixed>|null
     */
    public static function getDefaults(string $slug): ?array
    {
        return match ($slug) {
            self::SLUG_RETURN_REFUND => [
                'slug' => self::SLUG_RETURN_REFUND,
                'eyebrow' => 'Hassle-free support',
                'title' => 'Return & Refund Policy',
                'description' => 'Clear guidelines on product returns, replacements, and refunds when shopping with Classy Missy.',
                'summary_title' => 'Quick summary',
                'summary_text' => 'Report damaged or wrong items within 48 hours of delivery with your order number and unboxing video. Approved refunds complete within 5–7 business days.',
                'badge_text' => '100% authentic product guarantee',
                'contact_email' => 'hello@classymissy.com',
                'banner_image' => null,
                'sections' => [
                    [
                        'title' => 'Eligibility for returns',
                        'content' => "We want you to shop with complete confidence. You may request a return or exchange within 48 hours of receiving your delivery if the product arrived damaged, leaked, expired, defective, or differs from what you ordered.\n\nReturned items must be unused, unopened, and in their original packaging with all seals, tags, and protective wrapping intact. Due to hygiene and safety standards, opened or used skincare, cosmetic, and personal care items cannot be returned unless proven defective.",
                    ],
                    [
                        'title' => 'Unboxing proof & verification',
                        'content' => "To ensure a smooth and fast resolution for damaged, broken, or missing items, we kindly ask customers to record a continuous unboxing video clearly showing the sealed parcel label before opening.\n\nPlease share your order number along with the unboxing video or clear photos of the issue within 48 hours of delivery via our customer care email or official social channels.",
                    ],
                    [
                        'title' => 'Non-returnable items',
                        'content' => "Items purchased during clearance sales, promotional giveaways, gift cards, or products showing signs of customer misuse or broken security seals are not eligible for return.\n\nChange-of-mind returns after accepting an open-box Cash on Delivery parcel are generally not accepted once the delivery rider has departed.",
                    ],
                    [
                        'title' => 'Exchange & replacement process',
                        'content' => "Once your return claim is verified and approved by our quality team, we will arrange a pickup through our courier partner and send a fresh replacement as quickly as possible.\n\nIf the exact product is out of stock, you may choose an alternative product of equal value or request a full refund.",
                    ],
                    [
                        'title' => 'Refund timeline & method',
                        'content' => "Approved refunds are processed within 5 to 7 business days after the returned parcel passes our inspection.\n\nRefunds for Cash on Delivery orders are issued via mobile financial services (bKash / Nagad) or bank transfer as preferred by the customer. Delivery charges are non-refundable unless the return is due to an error on our part.",
                    ],
                    [
                        'title' => 'Contact customer care',
                        'content' => 'Have a question about a return, exchange, or refund status? Reach out to our support team at hello@classymissy.com with your Order Number and contact details, and we will gladly assist you.',
                    ],
                ],
            ],
            self::SLUG_PRE_ORDER => [
                'slug' => self::SLUG_PRE_ORDER,
                'eyebrow' => 'Reserve upcoming favorites',
                'title' => 'Pre-Order Policy',
                'description' => 'Everything you need to know about reserving out-of-stock or upcoming international beauty products.',
                'summary_title' => 'Pre-Order at a glance',
                'summary_text' => 'Typical arrival window is 12–21 business days. Sourced 100% authentic from authorized distributors and dispatched nationwide once verified.',
                'badge_text' => 'Carefully inspected before dispatch',
                'contact_email' => 'hello@classymissy.com',
                'banner_image' => null,
                'sections' => [
                    [
                        'title' => 'What is a Pre-Order?',
                        'content' => "Pre-order allows you to reserve upcoming, newly launched, or high-demand authentic skincare and beauty products before they arrive at our local warehouse.\n\nBy placing a pre-order, your requested item is sourced directly from authorized global distributors and reserved exclusively for you upon arrival.",
                    ],
                    [
                        'title' => 'Estimated delivery timeline',
                        'content' => "Pre-order items typically arrive and ship within 12 to 21 business days from the date of order confirmation, depending on international transit and customs clearance schedules.\n\nEstimated dispatch dates listed on product pages are our best projections. If a shipment experiences unexpected customs or airline delays, our team will notify you promptly.",
                    ],
                    [
                        'title' => 'Order confirmation & payment',
                        'content' => "Once you submit a pre-order, our team may call or message you to confirm your order details, shipping address, and expected arrival timeframe.\n\nFor standard items, Cash on Delivery (COD) applies upon local dispatch. For high-value or special-request pre-orders, a partial booking confirmation may be requested and clearly communicated beforehand.",
                    ],
                    [
                        'title' => 'Combining In-Stock and Pre-Order items',
                        'content' => 'If your cart includes both ready-stock items and pre-order items, we may either ship everything together once the pre-order arrives or dispatch ready-stock items separately upon request (standard delivery charges apply per shipment).',
                    ],
                    [
                        'title' => 'Cancellations & unavailability',
                        'content' => "Pre-orders can only be modified or cancelled within 24 hours of confirmation before international procurement is finalized.\n\nIn the rare event that a brand discontinues an item or a pre-order item becomes unavailable from the supplier, we will inform you immediately and issue a full refund of any advance amount paid.",
                    ],
                    [
                        'title' => 'Questions about your Pre-Order?',
                        'content' => 'You can check updates anytime on our Track Order page or reach our support team at hello@classymissy.com with your Order Number.',
                    ],
                ],
            ],
            default => null,
        };
    }

    public static function getSettingKey(string $slug): ?string
    {
        return match ($slug) {
            self::SLUG_RETURN_REFUND => 'policy_return_refund',
            self::SLUG_PRE_ORDER => 'policy_pre_order',
            default => null,
        };
    }

    /**
     * Get merged policy data from database settings or defaults.
     *
     * @return array<string, mixed>|null
     */
    public static function getPolicy(string $slug): ?array
    {
        $defaults = self::getDefaults($slug);
        $key = self::getSettingKey($slug);
        if (! $defaults || ! $key) {
            return null;
        }

        $raw = Setting::get($key);
        if (! $raw) {
            return $defaults;
        }

        $decoded = is_string($raw) ? json_decode($raw, true) : (is_array($raw) ? $raw : null);
        if (! is_array($decoded)) {
            return $defaults;
        }

        return array_merge($defaults, $decoded, [
            'slug' => $slug,
            'sections' => isset($decoded['sections']) && is_array($decoded['sections'])
                ? $decoded['sections']
                : $defaults['sections'],
        ]);
    }

    /**
     * Persist updated policy data to settings table.
     *
     * @param array<string, mixed> $data
     */
    public static function savePolicy(string $slug, array $data): void
    {
        $key = self::getSettingKey($slug);
        if (! $key) {
            return;
        }

        Setting::set($key, json_encode($data, JSON_UNESCAPED_UNICODE));
    }
}
