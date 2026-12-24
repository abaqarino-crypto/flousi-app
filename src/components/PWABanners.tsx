import { useState } from 'react';
import { Download, Share2, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="mb-3 flex items-center gap-2 rounded-2xl border border-[#E5C98B] bg-[#FDF7E6] px-4 py-2.5 text-xs font-semibold text-[#7A4E08]">
      <WifiOff size={15} className="shrink-0" />
      <span>أنت أوفلاين دلوقتي — كل عملياتك محفوظة على جهازك وشغالة عادي.</span>
    </div>
  );
}

interface PWAInstallPanelProps {
  compact?: boolean;
}

export function PWAInstallPanel({ compact = false }: PWAInstallPanelProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return compact ? null : (
      <div className="rounded-2xl border border-[#CCE5DC] bg-[#F2F9F6] px-4 py-3 text-sm font-medium text-[#0D6E52]">
        التطبيق مثبّت بالفعل على جهازك وشغال كأيقونة مستقلة وأوفلاين.
      </div>
    );
  }

  return (
    <>
      <div
        className={`flex flex-col gap-3 rounded-2xl border border-[#DAE3DE] bg-white ${
          compact ? 'p-3.5 sm:flex-row sm:items-center sm:justify-between' : 'p-4'
        }`}
      >
        <div className="flex items-center gap-3">
          <img
            src="/pwa-192x192.png"
            alt="أيقونة فلوسي"
            className="h-11 w-11 shrink-0 rounded-xl"
          />
          <div>
            <p className="font-display text-sm font-bold text-[#111A17]">
              ثبّت «فلوسي» على شاشة فونك
            </p>
            <p className="text-xs text-[#52635D]">
              يفتح زي التطبيقات بأيقونة على الرئيسية ويشتغل أوفلاين من غير نت.
            </p>
          </div>
        </div>

        <div className="flex gap-2 shrink-0">
          {isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D6E52] px-4 text-sm font-bold text-white hover:bg-[#0A5842] sm:flex-none whitespace-nowrap"
            >
              <Download size={16} />
              <span>تثبيت التطبيق</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D6E52] px-4 text-sm font-bold text-white hover:bg-[#0A5842] sm:flex-none whitespace-nowrap"
            >
              {isIOS ? <Share2 size={16} /> : <Download size={16} />}
              <span>طريقة التثبيت</span>
            </button>
          )}
        </div>
      </div>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D1A15]/50 p-0 backdrop-blur-[2px] md:items-center md:p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-5 pb-safe shadow-xl md:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#111A17]">
                إزاي تثبّت التطبيق على الفون
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="إغلاق"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F1F5F3]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#22302B]">
              <div className="rounded-2xl bg-[#F4F7F6] p-3.5">
                <p className="font-bold text-[#0D6E52]">على أندرويد (Chrome)</p>
                <ol className="mt-1.5 list-decimal space-y-1 pr-5 text-xs leading-relaxed">
                  <li>افتح رابط التطبيق المنشور في متصفح Chrome.</li>
                  <li>دوس على الـ 3 نقط (⋮) فوق على الجنب.</li>
                  <li>اختار <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li>
                  <li>هتنزل أيقونة «فلوسي» على الشاشة ويشتغل معاك حتى من غير نت.</li>
                </ol>
              </div>

              <div className="rounded-2xl bg-[#F4F7F6] p-3.5">
                <p className="font-bold text-[#1E5B7A]">على آيفون (Safari)</p>
                <ol className="mt-1.5 list-decimal space-y-1 pr-5 text-xs leading-relaxed">
                  <li>افتح رابط التطبيق المنشور في Safari.</li>
                  <li>دوس زر المشاركة (السهم اللي طالع لفوق).</li>
                  <li>اختار <strong>«Add to Home Screen / إضافة للشاشة الرئيسية»</strong>.</li>
                </ol>
              </div>

              <div className="rounded-2xl bg-[#FDF8EC] p-3.5 text-xs leading-relaxed text-[#6E4706]">
                <p className="font-bold">ملحوظة مهمة بخصوص أزرار المنصة:</p>
                <p className="mt-1">
                  <strong>Publish / Deploy</strong> هو الاختيار الصح لتثبيت التطبيق على فونك لأنه بيديك رابط HTTPS دايم يشتغل عليه الـ PWA والأوفلاين.
                  أما <strong>Share</strong> فهو للمعاينة السريعة، و<strong>Download code</strong> للمطورين لو هترفع الكود على استضافة تانية.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 min-h-[48px] w-full rounded-2xl bg-[#111A17] text-sm font-bold text-white"
            >
              تمام فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
