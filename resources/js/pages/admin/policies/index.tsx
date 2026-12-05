import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    Clock,
    ExternalLink,
    FileText,
    Plus,
    RefreshCw,
    RotateCcw,
    Save,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { SingleImageUpload } from '@/components/single-image-upload';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type PolicySection = {
    title: string;
    content: string;
};

export type PolicyPageData = {
    slug: 'return-refund-policy' | 'pre-order-policy';
    eyebrow: string;
    title: string;
    description: string;
    summary_title: string;
    summary_text: string;
    badge_text: string;
    contact_email: string;
    banner_image: string | null;
    sections: PolicySection[];
};

type Props = {
    returnRefund: PolicyPageData;
    preOrder: PolicyPageData;
};

type PolicyTab = 'return-refund-policy' | 'pre-order-policy';

function PolicyEditorForm({ initialData }: { initialData: PolicyPageData }) {
    const [eyebrow, setEyebrow] = useState(initialData.eyebrow || '');
    const [title, setTitle] = useState(initialData.title || '');
    const [description, setDescription] = useState(initialData.description || '');
    const [summaryTitle, setSummaryTitle] = useState(initialData.summary_title || '');
    const [summaryText, setSummaryText] = useState(initialData.summary_text || '');
    const [badgeText, setBadgeText] = useState(initialData.badge_text || '');
    const [contactEmail, setContactEmail] = useState(initialData.contact_email || '');
    const [bannerImage, setBannerImage] = useState<string | null>(initialData.banner_image || null);
    const [bannerFile, setBannerFile] = useState<File | null>(null);
    const [removeBanner, setRemoveBanner] = useState(false);
    const [sections, setSections] = useState<PolicySection[]>(
        initialData.sections?.length ? initialData.sections : [{ title: '', content: '' }]
    );
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setEyebrow(initialData.eyebrow || '');
        setTitle(initialData.title || '');
        setDescription(initialData.description || '');
        setSummaryTitle(initialData.summary_title || '');
        setSummaryText(initialData.summary_text || '');
        setBadgeText(initialData.badge_text || '');
        setContactEmail(initialData.contact_email || '');
        setBannerImage(initialData.banner_image || null);
        setBannerFile(null);
        setRemoveBanner(false);
        setSections(
            initialData.sections?.length ? initialData.sections : [{ title: '', content: '' }]
        );
    }, [initialData]);

    const handleAddSection = () => {
        setSections((prev) => [...prev, { title: '', content: '' }]);
    };

    const handleRemoveSection = (idx: number) => {
        if (sections.length <= 1) {
            toast.error('A policy page must have at least one section.');
            return;
        }
        setSections((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleSectionChange = (idx: number, field: 'title' | 'content', value: string) => {
        setSections((prev) =>
            prev.map((sec, i) => (i === idx ? { ...sec, [field]: value } : sec))
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!title.trim()) {
            toast.error('Page title is required.');
            return;
        }

        const validSections = sections.filter((s) => s.title.trim() && s.content.trim());
        if (validSections.length === 0) {
            toast.error('Please include at least one section with title and content.');
            return;
        }

        setSaving(true);
        const formData = new FormData();
        formData.append('eyebrow', eyebrow);
        formData.append('title', title);
        formData.append('description', description);
        formData.append('summary_title', summaryTitle);
        formData.append('summary_text', summaryText);
        formData.append('badge_text', badgeText);
        formData.append('contact_email', contactEmail);
        if (bannerImage) {
            formData.append('banner_image', bannerImage);
        }
        if (removeBanner) {
            formData.append('remove_banner_image', '1');
        }
        if (bannerFile) {
            formData.append('banner_image_file', bannerFile);
        }

        validSections.forEach((sec, idx) => {
            formData.append(`sections[${idx}][title]`, sec.title.trim());
            formData.append(`sections[${idx}][content]`, sec.content.trim());
        });

        router.post(`/admin/policies/${initialData.slug}`, formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSaving(false);
                setBannerFile(null);
                setRemoveBanner(false);
            },
            onError: (err) => {
                setSaving(false);
                const firstErr = Object.values(err)[0];
                toast.error(firstErr ? String(firstErr) : 'Failed to save policy changes.');
            },
        });
    };

    const handleReset = () => {
        if (!confirm(`Reset "${initialData.title}" back to its default content?`)) return;
        setSaving(true);
        router.post(
            `/admin/policies/${initialData.slug}`,
            { action: 'reset' },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSaving(false);
                },
                onError: () => setSaving(false),
            }
        );
    };

    const storefrontPreviewUrl =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
            ? `http://${window.location.hostname}:5173/${initialData.slug}`
            : `/${initialData.slug}`;

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Banner & Page Header */}
            <Card className="border-neutral-200 dark:border-neutral-800">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <CardTitle className="text-base">Banner &amp; Page Header</CardTitle>
                        <CardDescription className="text-xs">
                            Configure the banner headline, introductory description, and optional banner photo.
                        </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <a
                            href={storefrontPreviewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                        >
                            <ExternalLink className="size-3.5" />
                            <span>View Live Page</span>
                        </a>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleReset}
                            disabled={saving}
                            className="text-xs"
                        >
                            <RotateCcw className="size-3.5 mr-1" />
                            Reset Default
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Eyebrow Subtitle</Label>
                            <Input
                                value={eyebrow}
                                onChange={(e) => setEyebrow(e.target.value)}
                                placeholder="e.g. Hassle-free support"
                                className="text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Page Title *</Label>
                            <Input
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Page heading"
                                className="text-xs"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Short Description</Label>
                        <textarea
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief overview shown in the top banner..."
                            className="w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-xs shadow-xs focus:border-primary focus:outline-none dark:border-neutral-700"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">
                            Custom Banner Image (optional — uses default theme image if empty)
                        </Label>
                        <SingleImageUpload
                            value={removeBanner ? null : bannerImage}
                            onChange={(val) => {
                                if (val instanceof File) {
                                    setBannerFile(val);
                                    setRemoveBanner(false);
                                } else if (val === null) {
                                    setBannerFile(null);
                                    setBannerImage(null);
                                    setRemoveBanner(true);
                                }
                            }}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Sidebar Summary Card */}
            <Card className="border-neutral-200 dark:border-neutral-800">
                <CardHeader>
                    <CardTitle className="text-base">Sidebar Summary Box</CardTitle>
                    <CardDescription className="text-xs">
                        Quick highlights and support contact displayed alongside the policy sections.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Summary Heading</Label>
                            <Input
                                value={summaryTitle}
                                onChange={(e) => setSummaryTitle(e.target.value)}
                                placeholder="Quick summary"
                                className="text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Highlight Badge Text</Label>
                            <Input
                                value={badgeText}
                                onChange={(e) => setBadgeText(e.target.value)}
                                placeholder="100% authentic product guarantee"
                                className="text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Support Email</Label>
                            <Input
                                type="email"
                                value={contactEmail}
                                onChange={(e) => setContactEmail(e.target.value)}
                                placeholder="hello@classymissy.com"
                                className="text-xs"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Summary Body Text</Label>
                        <textarea
                            rows={3}
                            value={summaryText}
                            onChange={(e) => setSummaryText(e.target.value)}
                            placeholder="Key takeaway points for customers..."
                            className="w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-xs shadow-xs focus:border-primary focus:outline-none dark:border-neutral-700"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Policy Content Sections */}
            <Card className="border-neutral-200 dark:border-neutral-800">
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                    <div>
                        <CardTitle className="text-base">Policy Sections</CardTitle>
                        <CardDescription className="text-xs">
                            Add, update, or remove numbered sections. Leave a blank line between paragraphs for separate paragraphs.
                        </CardDescription>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddSection} className="text-xs shrink-0">
                        <Plus className="size-3.5 mr-1" />
                        Add Section
                    </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                    {sections.map((section, idx) => (
                        <div
                            key={idx}
                            className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-neutral-50/50 dark:bg-neutral-900/30"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-200">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-[11px]">
                                        {String(idx + 1).padStart(2, '0')}
                                    </span>
                                    Section {idx + 1}
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveSection(idx)}
                                    className="h-7 px-2 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Section Heading *</Label>
                                <Input
                                    required
                                    value={section.title}
                                    onChange={(e) => handleSectionChange(idx, 'title', e.target.value)}
                                    placeholder="Section title"
                                    className="text-xs bg-white dark:bg-neutral-900"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Section Content *</Label>
                                <textarea
                                    required
                                    rows={4}
                                    value={section.content}
                                    onChange={(e) => handleSectionChange(idx, 'content', e.target.value)}
                                    placeholder="Write policy details here... Use an empty line between paragraphs."
                                    className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs leading-relaxed shadow-xs focus:border-primary focus:outline-none dark:border-neutral-700 dark:bg-neutral-900"
                                />
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <div className="flex justify-end">
                <Button
                    type="submit"
                    disabled={saving}
                    className="bg-primary hover:bg-[var(--primary-hover)] text-white text-xs font-semibold px-6"
                >
                    <Save className="size-3.5 mr-1.5" />
                    {saving ? 'Saving Changes...' : `Save ${title || 'Policy'}`}
                </Button>
            </div>
        </form>
    );
}

export default function PoliciesIndex({ returnRefund, preOrder }: Props) {
    const [activeTab, setActiveTab] = useState<PolicyTab>('return-refund-policy');

    return (
        <div className="flex flex-1 flex-col gap-6 p-6">
            <Head title="Policy Pages Management" />

            <div>
                <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <FileText className="size-6 text-primary" />
                    <span>Policy Pages Management</span>
                </h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    Manage dynamic content for Return &amp; Refund Policy and Pre-Order Policy pages displayed in the storefront footer.
                </p>
            </div>

            {/* Policy Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-[#25293c] border border-neutral-200 dark:border-[#434968] w-fit">
                <button
                    type="button"
                    onClick={() => setActiveTab('return-refund-policy')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'return-refund-policy'
                            ? 'bg-white text-primary shadow-xs dark:bg-[#2f3349] dark:text-primary'
                            : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                    }`}
                >
                    <RefreshCw className="size-3.5" />
                    <span>Return &amp; Refund Policy</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('pre-order-policy')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'pre-order-policy'
                            ? 'bg-white text-primary shadow-xs dark:bg-[#2f3349] dark:text-primary'
                            : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                    }`}
                >
                    <Clock className="size-3.5" />
                    <span>Pre-Order Policy</span>
                </button>
            </div>

            {activeTab === 'return-refund-policy' ? (
                <PolicyEditorForm key={`rr-${returnRefund.sections?.length}-${returnRefund.title}`} initialData={returnRefund} />
            ) : (
                <PolicyEditorForm key={`po-${preOrder.sections?.length}-${preOrder.title}`} initialData={preOrder} />
            )}
        </div>
    );
}

PoliciesIndex.layout = () => ({
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: '/dashboard',
        },
        {
            title: 'Policy Pages',
            href: '/admin/policies',
        },
    ],
});
