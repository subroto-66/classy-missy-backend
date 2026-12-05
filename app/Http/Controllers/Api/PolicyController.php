<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PolicyPageService;
use Illuminate\Http\JsonResponse;

class PolicyController extends Controller
{
    public function show(string $slug): JsonResponse
    {
        $policy = PolicyPageService::getPolicy($slug);

        if (! $policy) {
            return response()->json([
                'status' => 'error',
                'message' => 'Policy page not found.',
            ], 404);
        }

        if (! empty($policy['banner_image']) && str_starts_with((string) $policy['banner_image'], '/')) {
            $policy['banner_image'] = url($policy['banner_image']);
        }

        return response()->json([
            'status' => 'success',
            'data' => $policy,
        ]);
    }
}
