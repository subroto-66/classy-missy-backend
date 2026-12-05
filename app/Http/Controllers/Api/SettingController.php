<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;

class SettingController extends Controller
{
    /**
     * Get all public settings for the storefront.
     */
    public function index(): JsonResponse
    {
        $frontendLogo = Setting::get('frontend_logo');
        if (!$frontendLogo || $frontendLogo === '/logo.svg') {
            $adminLogo = Setting::get('admin_logo');
            if ($adminLogo && $adminLogo !== '/logo.svg') {
                $frontendLogo = $adminLogo;
            } else {
                $frontendLogo = $frontendLogo ?: '/logo.svg';
            }
        }

        $frontendLogoDark = Setting::get('frontend_logo_dark') ?: Setting::get('admin_logo_dark');

        return response()->json([
            'frontend_logo' => $frontendLogo,
            'frontend_logo_dark' => $frontendLogoDark,
            'favicon' => Setting::get('favicon', '/favicon.svg'),
            'primary_color' => Setting::get('primary_color', '#171717'),
            'site_title' => $siteTitle = (Setting::get('site_title') ?: Setting::get('admin_title', 'Classy Missy')),
            'site_tagline' => Setting::get('site_tagline', "Women's Fashion & Lifestyle"),
            'footer_copyright' => Setting::get('footer_copyright', "© {year} {$siteTitle}. All rights reserved."),
            'footer_tagline' => Setting::get('footer_tagline', 'Made with care, for your everyday style.'),
            'meta_title' => Setting::get('meta_title', 'Classy Missy - Trendy Women\'s Fashion & Online Boutique'),
            'meta_description' => Setting::get('meta_description', 'Discover chic and trendy women\'s fashion, luxury clothing, and premium dresses at Classy Missy. Exclusive collection with fast delivery across Bangladesh.'),
            'meta_keywords' => Setting::get('meta_keywords', 'classy missy, womens fashion, dresses, clothing, bangladesh ecommerce, boutique'),
            'meta_og_image' => Setting::get('meta_og_image', null),
            'shipping_inside_dhaka' => (float) Setting::get('shipping_inside_dhaka', 70),
            'shipping_outside_dhaka' => (float) Setting::get('shipping_outside_dhaka', 130),
            'free_shipping_min_amount' => (float) Setting::get('free_shipping_min_amount', 0),
            'cod_enabled' => (bool) Setting::get('cod_enabled', true),
            'payment_method' => 'cash_on_delivery',
            'facebook_pixel_id' => Setting::get('facebook_pixel_id', null),
            'facebook_pixel_code' => Setting::get('facebook_pixel_code', null),
            'google_analytics_id' => Setting::get('google_analytics_id', null),
            'google_analytics_code' => Setting::get('google_analytics_code', null),
        ]);
    }
}
