<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\PolicyPageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class PolicyController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/policies/index', [
            'returnRefund' => PolicyPageService::getPolicy(PolicyPageService::SLUG_RETURN_REFUND),
            'preOrder' => PolicyPageService::getPolicy(PolicyPageService::SLUG_PRE_ORDER),
        ]);
    }

    public function update(Request $request, string $slug): RedirectResponse
    {
        $defaults = PolicyPageService::getDefaults($slug);
        if (! $defaults) {
            abort(404);
        }

        if ($request->input('action') === 'reset') {
            PolicyPageService::savePolicy($slug, $defaults);
            return back()->with('success', "{$defaults['title']} reset to default content.");
        }

        $validated = $request->validate([
            'eyebrow' => ['nullable', 'string', 'max:255'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'summary_title' => ['nullable', 'string', 'max:255'],
            'summary_text' => ['nullable', 'string', 'max:2000'],
            'badge_text' => ['nullable', 'string', 'max:255'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'banner_image' => ['nullable', 'string', 'max:500'],
            'banner_image_file' => ['nullable', 'image', 'max:10240'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.title' => ['required', 'string', 'max:255'],
            'sections.*.content' => ['required', 'string'],
        ]);

        $bannerImage = $validated['banner_image'] ?? null;
        if ($request->boolean('remove_banner_image')) {
            $bannerImage = null;
        }
        if ($request->hasFile('banner_image_file')) {
            $path = $request->file('banner_image_file')->store('policies', 'public');
            $bannerImage = Storage::url($path);
        }

        $sections = collect($validated['sections'])
            ->map(fn ($s) => [
                'title' => trim((string) $s['title']),
                'content' => trim((string) $s['content']),
            ])
            ->values()
            ->all();

        PolicyPageService::savePolicy($slug, [
            'slug' => $slug,
            'eyebrow' => trim((string) ($validated['eyebrow'] ?? '')),
            'title' => trim((string) $validated['title']),
            'description' => trim((string) ($validated['description'] ?? '')),
            'summary_title' => trim((string) ($validated['summary_title'] ?? '')),
            'summary_text' => trim((string) ($validated['summary_text'] ?? '')),
            'badge_text' => trim((string) ($validated['badge_text'] ?? '')),
            'contact_email' => trim((string) ($validated['contact_email'] ?? '')),
            'banner_image' => $bannerImage,
            'sections' => $sections,
        ]);

        return back()->with('success', "{$validated['title']} updated successfully.");
    }
}
