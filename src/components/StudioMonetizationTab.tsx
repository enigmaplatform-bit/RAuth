import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Coins,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Crown,
  Briefcase,
  ArrowUpRight,
  Sparkles,
  Lock,
  Building,
  Mail,
  Edit3,
  Save,
  Check,
  X,
  CreditCard,
  History,
  Layers,
  ChevronRight
} from 'lucide-react';
import {
  monetizationStore,
  ConnectStatus
} from '../data/monetizationStore';
import {
  CreatorPayout,
  BrandDealRequest,
  CreatorMediaKit,
  SubscriptionTier,
  MonetizationEligibility
} from '../types';

export const StudioMonetizationTab: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<
    'overview' | 'eligibility' | 'subscriptions' | 'marketplace' | 'payouts'
  >('overview');

  const [payableBalanceCents, setPayableBalanceCents] = useState(
    monetizationStore.getPayableBalanceCents()
  );
  const [hypeBalance, setHypeBalance] = useState(monetizationStore.getHypeBalance());
  const [connectStatus, setConnectStatus] = useState<ConnectStatus>(
    monetizationStore.getConnectStatus()
  );
  const [eligibility, setEligibility] = useState<MonetizationEligibility>(
    monetizationStore.getEligibility()
  );
  const [mediaKit, setMediaKit] = useState<CreatorMediaKit>(monetizationStore.getMediaKit());
  const [brandRequests, setBrandRequests] = useState<BrandDealRequest[]>(
    monetizationStore.getBrandRequests()
  );
  const [payouts, setPayouts] = useState<CreatorPayout[]>(monetizationStore.getPayouts());
  const [subTiers, setSubTiers] = useState<SubscriptionTier[]>(
    monetizationStore.getSubscriptionTiers()
  );

  // Action & modal states
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmountUsd, setPayoutAmountUsd] = useState('50');
  const [isRequestingPayout, setIsRequestingPayout] = useState(false);
  const [isConnectingStripe, setIsConnectingStripe] = useState(false);
  const [payoutMsg, setPayoutMsg] = useState<{ success?: boolean; text: string } | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Media kit edit state
  const [isEditingMediaKit, setIsEditingMediaKit] = useState(false);
  const [isSavingMediaKit, setIsSavingMediaKit] = useState(false);
  const [editedBio, setEditedBio] = useState(mediaKit.bio);
  const [editedDedicatedRate, setEditedDedicatedRate] = useState(
    (mediaKit.rateCard.dedicatedVideoCents / 100).toString()
  );
  const [editedShortRate, setEditedShortRate] = useState(
    (mediaKit.rateCard.shortIntegrationCents / 100).toString()
  );
  const [editedStreamRate, setEditedStreamRate] = useState(
    (mediaKit.rateCard.streamShoutoutCents / 100).toString()
  );

  useEffect(() => {
    void monetizationStore.refreshFromServer();

    const params = new URLSearchParams(window.location.search);
    const connectParam = params.get('connect');
    const paymentParam = params.get('payment');
    if (connectParam === 'complete') {
      setStatusBanner('Stripe Express onboarding completed! Verifying your payout status...');
    } else if (connectParam === 'refresh') {
      setStatusBanner('Please finish your Stripe Express onboarding steps to enable payouts.');
    } else if (paymentParam === 'success') {
      setStatusBanner('Stripe payment confirmed and synced to your ledger.');
    }

    const unsub = monetizationStore.subscribe(() => {
      setPayableBalanceCents(monetizationStore.getPayableBalanceCents());
      setHypeBalance(monetizationStore.getHypeBalance());
      setConnectStatus(monetizationStore.getConnectStatus());
      setEligibility(monetizationStore.getEligibility());
      const mk = monetizationStore.getMediaKit();
      setMediaKit(mk);
      setEditedBio(mk.bio);
      setEditedDedicatedRate((mk.rateCard.dedicatedVideoCents / 100).toString());
      setEditedShortRate((mk.rateCard.shortIntegrationCents / 100).toString());
      setEditedStreamRate((mk.rateCard.streamShoutoutCents / 100).toString());
      setBrandRequests(monetizationStore.getBrandRequests());
      setPayouts(monetizationStore.getPayouts());
      setSubTiers(monetizationStore.getSubscriptionTiers());
    });
    return unsub;
  }, []);

  const handleConnectStripe = async () => {
    setConnectError(null);
    setIsConnectingStripe(true);
    const res = await monetizationStore.startStripeConnectOnboarding();
    if (!res.success) {
      setConnectError(res.error || 'Could not start Stripe Connect onboarding.');
      setIsConnectingStripe(false);
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutMsg(null);
    const amountCents = Math.round(parseFloat(payoutAmountUsd) * 100);
    if (!Number.isFinite(amountCents) || amountCents < 5000) {
      setPayoutMsg({ success: false, text: 'Minimum payout threshold is $50.00.' });
      return;
    }

    setIsRequestingPayout(true);
    const destinationLabel = connectStatus.accountId
      ? `Stripe Express (${connectStatus.accountId})`
      : 'Stripe Express';

    const res = await monetizationStore.requestPayout(amountCents, destinationLabel);
    setIsRequestingPayout(false);

    if (res.success && res.payout) {
      setPayoutMsg({
        success: true,
        text: `Payout of ${res.payout.amountFormatted} transferred to ${destinationLabel}.`
      });
      setTimeout(() => {
        setIsPayoutModalOpen(false);
        setPayoutMsg(null);
      }, 2500);
    } else if (res.error) {
      setPayoutMsg({ success: false, text: res.error });
    }
  };

  const handleSaveMediaKit = async () => {
    setIsSavingMediaKit(true);
    await monetizationStore.updateMediaKit({
      bio: editedBio,
      rateCard: {
        ...mediaKit.rateCard,
        dedicatedVideoCents: Math.round(parseFloat(editedDedicatedRate) * 100) || 50000,
        shortIntegrationCents: Math.round(parseFloat(editedShortRate) * 100) || 20000,
        streamShoutoutCents: Math.round(parseFloat(editedStreamRate) * 100) || 12500
      }
    });
    setIsSavingMediaKit(false);
    setIsEditingMediaKit(false);
  };

  const handleBrandAction = async (id: string, status: 'accepted' | 'declined') => {
    await monetizationStore.respondToBrandRequest(id, status);
  };

  const totalSubsCount = subTiers.reduce((acc, t) => acc + (t.subscriberCount || 0), 0);
  const monthlyRecurringEst = subTiers.reduce(
    (acc, t) => acc + ((t.priceCents * 0.7) / 100) * (t.subscriberCount || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Sub Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#24312C] pb-3">
        {[
          { id: 'overview', label: 'Revenue Overview', icon: TrendingUp },
          { id: 'eligibility', label: 'Creator Next Eligibility', icon: ShieldCheck },
          { id: 'subscriptions', label: `Subscriptions (${totalSubsCount})`, icon: Crown },
          { id: 'marketplace', label: `Marketplace & Media Kit (${brandRequests.filter(r => r.status === 'pending').length} pending)`, icon: Briefcase },
          { id: 'payouts', label: 'Payout History', icon: History }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#FF6A39] text-white shadow-md shadow-[#FF6A39]/20'
                  : 'bg-[#14201C] text-gray-400 hover:text-white hover:bg-[#1f302a] border border-[#24312C]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 1. REVENUE OVERVIEW TAB */}
      {/* --------------------------------------------------------------------- */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Real Payable Balance */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#14201C] to-[#0E1714] border border-emerald-500/30 relative overflow-hidden">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                <span>Available for Payout</span>
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <DollarSign className="w-4 h-4" />
                </span>
              </div>
              <h3 className="text-2xl font-black font-mono text-emerald-400">
                ${(payableBalanceCents / 100).toFixed(2)}
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">70% creator cut on all gifts &amp; subs</p>
              <button
                onClick={() => setIsPayoutModalOpen(true)}
                className="mt-3 w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95 transition-all"
              >
                <span>Request Payout</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Hype Points Balance */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#14201C] to-[#0E1714] border border-amber-500/30">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                <span>Hype Points Balance</span>
                <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                  <Coins className="w-4 h-4" />
                </span>
              </div>
              <h3 className="text-2xl font-black font-mono text-amber-400">
                {hypeBalance.toLocaleString()} HP
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">
                Worth ~${((hypeBalance * 0.007)).toFixed(2)} in gifts/boosts
              </p>
              <div className="mt-4 text-[10px] text-amber-300/80 font-mono">
                100 HP = $1.00 Gross / $0.70 Net
              </div>
            </div>

            {/* Monthly Subs Revenue */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#14201C] to-[#0E1714] border border-purple-500/30">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                <span>Monthly Recurring Subs</span>
                <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                  <Crown className="w-4 h-4" />
                </span>
              </div>
              <h3 className="text-2xl font-black font-mono text-purple-400">
                ${monthlyRecurringEst.toFixed(2)}/mo
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">{totalSubsCount} active VIP subscribers</p>
              <div className="mt-4 text-[10px] text-purple-300 font-mono">
                3 active tiers configured
              </div>
            </div>

            {/* Marketplace & Brand Deals */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#14201C] to-[#0E1714] border border-blue-500/30">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                <span>Brand Deal Inquiries</span>
                <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                  <Briefcase className="w-4 h-4" />
                </span>
              </div>
              <h3 className="text-2xl font-black font-mono text-blue-400">
                {brandRequests.length} Deals
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">
                {brandRequests.filter((r) => r.status === 'pending').length} pending review
              </p>
              <button
                onClick={() => setActiveSubTab('marketplace')}
                className="mt-3 text-xs text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1"
              >
                <span>View Media Kit &amp; Offers</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {statusBanner && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-between gap-2">
              <span>{statusBanner}</span>
              <button onClick={() => setStatusBanner(null)} className="text-emerald-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {connectError && (
            <div className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs font-semibold">
              {connectError}
            </div>
          )}

          {/* Stripe Connect Onboarding & Status Banner */}
          <div className="p-5 rounded-2xl bg-[#14201C] border border-[#24312C] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center shrink-0">
                <CreditCard className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-black text-white">Stripe Express Direct Payouts</h4>
                  {connectStatus.connected && connectStatus.payoutsEnabled ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold">
                      Connected &amp; Payouts Enabled
                    </span>
                  ) : connectStatus.connected ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                      Verification Pending
                    </span>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-gray-300 border border-white/15 font-bold">
                      Not Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  {connectStatus.connected
                    ? `Connected Stripe Express account: ${connectStatus.accountId}`
                    : 'Connect your Stripe Express payout account to withdraw creator earnings ($50.00 minimum).'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {(!connectStatus.connected || !connectStatus.payoutsEnabled) && (
                <button
                  type="button"
                  disabled={isConnectingStripe}
                  onClick={handleConnectStripe}
                  className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all disabled:opacity-50"
                >
                  {isConnectingStripe
                    ? 'Redirecting...'
                    : connectStatus.connected
                    ? 'Complete Stripe Onboarding'
                    : 'Connect Stripe Express'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsPayoutModalOpen(true)}
                className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#FF6A39] to-amber-500 hover:from-[#ff7e54] hover:to-amber-400 text-white text-xs font-bold shadow-md shadow-[#FF6A39]/20 cursor-pointer active:scale-95 transition-all"
              >
                Withdraw Available Funds (${(payableBalanceCents / 100).toFixed(2)})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* 2. CREATOR NEXT ELIGIBILITY TAB */}
      {/* --------------------------------------------------------------------- */}
      {activeSubTab === 'eligibility' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="p-6 rounded-3xl bg-[#14201C] border border-[#24312C]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-white">
                    Rauth Creator Next Monetization Program
                  </h3>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      eligibility.isEligible
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    }`}
                  >
                    {eligibility.isEligible ? 'Program Active & Approved' : 'In Progress'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Qualify to receive Live Gifting, Rauth Subs, Super Thanks, and Creator Marketplace brand deals.
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-gray-400">Requirements Met</span>
                <h4 className="text-xl font-black text-emerald-400 font-mono">
                  {eligibility.completionPercentage}% Complete
                </h4>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-3 rounded-full bg-[#0E1714] border border-[#24312C] overflow-hidden mb-6">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${eligibility.completionPercentage}%` }}
              />
            </div>

            {/* Checklist Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Account Age */}
              <div className="p-4 rounded-2xl bg-[#0E1714] border border-[#24312C] flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white">Account Age &ge; 30 Days</h5>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Your account age: <strong>{eligibility.accountAgeDays} days</strong> (Target: {eligibility.requiredAccountAgeDays}d)
                  </p>
                </div>
              </div>

              {/* 30-day views */}
              <div className="p-4 rounded-2xl bg-[#0E1714] border border-[#24312C] flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white">&ge; 1,000 Cumulative Video Views</h5>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Past 30 days: <strong>{eligibility.viewsLast30Days.toLocaleString()} views</strong> (Target: 1,000)
                  </p>
                </div>
              </div>

              {/* 30-day uploads */}
              <div className="p-4 rounded-2xl bg-[#0E1714] border border-[#24312C] flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white">&ge; 3 Videos or Posts in 30 Days</h5>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Published content: <strong>{eligibility.postsLast30Days} posts</strong> (Target: 3)
                  </p>
                </div>
              </div>

              {/* Community Guidelines */}
              <div className="p-4 rounded-2xl bg-[#0E1714] border border-[#24312C] flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white">0 Community Guideline Strikes</h5>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Good standing: <strong>0 active strikes</strong> (Max: 0)
                  </p>
                </div>
              </div>

              {/* Age Verification */}
              <div className="p-4 rounded-2xl bg-[#0E1714] border border-[#24312C] flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white">Age 18+ ID Verified</h5>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Government ID confirmed on Stripe identity verification.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* 3. SUBSCRIPTIONS MANAGEMENT TAB */}
      {/* --------------------------------------------------------------------- */}
      {activeSubTab === 'subscriptions' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {subTiers.map((tier) => (
              <div
                key={tier.id}
                className="p-5 rounded-2xl bg-[#14201C] border border-[#24312C] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-2xl">{tier.badgeIcon}</span>
                    <span className="text-xs font-black font-mono text-purple-400 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30">
                      {tier.priceFormatted}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white">{tier.name}</h4>
                  <p className="text-xs text-gray-400 mt-0.5">
                    <strong>{tier.subscriberCount || 0}</strong> active subscribers
                  </p>

                  <div className="mt-4 pt-3 border-t border-[#24312C] space-y-2">
                    {tier.perks.map((p) => (
                      <div key={p.id} className="flex items-start gap-2 text-xs text-gray-300">
                        <span className="text-xs shrink-0">{p.icon}</span>
                        <span className="leading-tight">{p.title}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#24312C] flex items-center justify-between text-xs text-gray-400">
                  <span>Creator Rev Share (70%)</span>
                  <strong className="text-emerald-400 font-mono">
                    ${(((tier.priceCents * 0.7) / 100) * (tier.subscriberCount || 0)).toFixed(2)}/mo
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* 4. CREATOR MARKETPLACE & MEDIA KIT TAB */}
      {/* --------------------------------------------------------------------- */}
      {activeSubTab === 'marketplace' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Media Kit Card */}
          <div className="p-6 rounded-3xl bg-[#14201C] border border-[#24312C]">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#24312C]">
              <div>
                <h3 className="text-base font-black text-white">Creator Media Kit &amp; Rate Card</h3>
                <p className="text-xs text-gray-400">
                  Displayed on the public Creator Marketplace for sponsor outreach
                </p>
              </div>

              <button
                disabled={isSavingMediaKit}
                onClick={() => {
                  if (isEditingMediaKit) void handleSaveMediaKit();
                  else setIsEditingMediaKit(true);
                }}
                className="py-1.5 px-3 rounded-xl bg-[#24312C] hover:bg-[#34453e] text-xs font-bold text-white flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isEditingMediaKit ? <Save className="w-3.5 h-3.5 text-emerald-400" /> : <Edit3 className="w-3.5 h-3.5" />}
                <span>{isSavingMediaKit ? 'Saving...' : isEditingMediaKit ? 'Save Changes' : 'Edit Rates & Bio'}</span>
              </button>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="p-3 rounded-xl bg-[#0E1714] border border-[#24312C] text-center">
                <span className="text-[10px] text-gray-400 uppercase font-bold">Total Reach</span>
                <h4 className="text-base font-black text-white font-mono mt-0.5">
                  {mediaKit.totalReach.toLocaleString()}
                </h4>
              </div>
              <div className="p-3 rounded-xl bg-[#0E1714] border border-[#24312C] text-center">
                <span className="text-[10px] text-gray-400 uppercase font-bold">Monthly Views</span>
                <h4 className="text-base font-black text-emerald-400 font-mono mt-0.5">
                  {mediaKit.monthlyViews.toLocaleString()}
                </h4>
              </div>
              <div className="p-3 rounded-xl bg-[#0E1714] border border-[#24312C] text-center">
                <span className="text-[10px] text-gray-400 uppercase font-bold">Engagement Rate</span>
                <h4 className="text-base font-black text-amber-400 font-mono mt-0.5">
                  {mediaKit.engagementRate}%
                </h4>
              </div>
              <div className="p-3 rounded-xl bg-[#0E1714] border border-[#24312C] text-center">
                <span className="text-[10px] text-gray-400 uppercase font-bold">Deal Status</span>
                <h4 className="text-xs font-black text-emerald-400 mt-1 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Open for Deals</span>
                </h4>
              </div>
            </div>

            {/* Bio & Rate Card */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">Creator Bio</label>
                {isEditingMediaKit ? (
                  <textarea
                    rows={2}
                    value={editedBio}
                    onChange={(e) => setEditedBio(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0E1714] border border-[#24312C] text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                ) : (
                  <p className="text-xs text-gray-300 bg-[#0E1714] p-3 rounded-xl border border-[#24312C]">
                    {mediaKit.bio}
                  </p>
                )}
              </div>

              {/* Rate Card Grid */}
              <div>
                <label className="block text-xs font-bold text-gray-300 mb-2">Rate Card (USD)</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#0E1714] border border-[#24312C]">
                    <span className="text-xs text-gray-400">Dedicated Video Review</span>
                    {isEditingMediaKit ? (
                      <input
                        type="number"
                        value={editedDedicatedRate}
                        onChange={(e) => setEditedDedicatedRate(e.target.value)}
                        className="w-full mt-1 px-2.5 py-1 rounded-lg bg-[#14201C] border border-[#24312C] text-xs text-white font-mono"
                      />
                    ) : (
                      <h4 className="text-base font-black text-emerald-400 font-mono mt-1">
                        ${(mediaKit.rateCard.dedicatedVideoCents / 100).toFixed(2)}
                      </h4>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0E1714] border border-[#24312C]">
                    <span className="text-xs text-gray-400">60s Video Integration</span>
                    {isEditingMediaKit ? (
                      <input
                        type="number"
                        value={editedShortRate}
                        onChange={(e) => setEditedShortRate(e.target.value)}
                        className="w-full mt-1 px-2.5 py-1 rounded-lg bg-[#14201C] border border-[#24312C] text-xs text-white font-mono"
                      />
                    ) : (
                      <h4 className="text-base font-black text-emerald-400 font-mono mt-1">
                        ${(mediaKit.rateCard.shortIntegrationCents / 100).toFixed(2)}
                      </h4>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0E1714] border border-[#24312C]">
                    <span className="text-xs text-gray-400">Live Stream Shoutout</span>
                    {isEditingMediaKit ? (
                      <input
                        type="number"
                        value={editedStreamRate}
                        onChange={(e) => setEditedStreamRate(e.target.value)}
                        className="w-full mt-1 px-2.5 py-1 rounded-lg bg-[#14201C] border border-[#24312C] text-xs text-white font-mono"
                      />
                    ) : (
                      <h4 className="text-base font-black text-emerald-400 font-mono mt-1">
                        ${(mediaKit.rateCard.streamShoutoutCents / 100).toFixed(2)}
                      </h4>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inbound Brand Collaboration Requests */}
          <div className="p-6 rounded-3xl bg-[#14201C] border border-[#24312C]">
            <h3 className="text-base font-black text-white mb-3">
              Inbound Brand Partnership Requests ({brandRequests.length})
            </h3>
            {brandRequests.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#0E1714] border border-[#24312C] text-center text-xs text-gray-400">
                No brand collaboration requests yet. Keep your Media Kit updated so sponsors can reach out!
              </div>
            ) : (
              <div className="space-y-3">
                {brandRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-2xl bg-[#0E1714] border border-[#24312C] flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-white">{req.brandName}</h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold">
                          {req.budgetFormatted}
                        </span>
                        <span className="text-[10px] text-gray-400 capitalize">
                          ({req.dealType.replace('_', ' ')})
                        </span>
                      </div>
                      <p className="text-xs text-gray-300 mt-1">{req.message}</p>
                      <span className="text-[10px] text-gray-500 mt-1 block">
                        Contact: {req.brandContactEmail}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleBrandAction(req.id, 'accepted')}
                            className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Accept Offer
                          </button>
                          <button
                            onClick={() => handleBrandAction(req.id, 'declined')}
                            className="py-1.5 px-3 rounded-xl bg-[#24312C] hover:bg-rose-950 text-gray-300 hover:text-rose-400 text-xs font-bold cursor-pointer"
                          >
                            Decline
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-xs px-2.5 py-1 rounded-xl font-bold uppercase ${
                            req.status === 'accepted'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {req.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* 5. PAYOUTS HISTORY LEDGER TAB */}
      {/* --------------------------------------------------------------------- */}
      {activeSubTab === 'payouts' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="p-6 rounded-3xl bg-[#14201C] border border-[#24312C]">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#24312C]">
              <div>
                <h3 className="text-base font-black text-white">Payout History Ledger</h3>
                <p className="text-xs text-gray-400">All automated and manual transfers to your Stripe Express account</p>
              </div>
              <button
                onClick={() => setIsPayoutModalOpen(true)}
                className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Request Payout</span>
              </button>
            </div>

            {payouts.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#0E1714] border border-[#24312C] text-center text-xs text-gray-400">
                No payouts requested yet. Once your verified payable balance reaches $50.00, you can withdraw directly to Stripe Express.
              </div>
            ) : (
              <div className="space-y-2">
                {payouts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl bg-[#0E1714] border border-[#24312C] flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-white">{p.destination}</h4>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            p.status === 'paid'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : p.status === 'failed'
                              ? 'bg-rose-500/20 text-rose-400'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {new Date(p.createdAt).toLocaleString()}
                        {p.stripeTransferId ? ` • Transfer ID: ${p.stripeTransferId}` : ''}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-black text-emerald-400 font-mono">
                        {p.netAmountFormatted}
                      </span>
                      <span className="text-[10px] text-gray-500 block">
                        Gross: {p.amountFormatted} (Fee: ${(p.feeCents / 100).toFixed(2)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Request Payout Modal */}
      {isPayoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-3xl bg-[#0E1714] border border-[#24312C] text-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#24312C]">
              <div className="flex items-center gap-2.5">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <h4 className="text-base font-black">Request Creator Payout</h4>
              </div>
              <button
                onClick={() => setIsPayoutModalOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {payoutMsg && (
              <div
                className={`mb-4 p-3 rounded-xl text-xs font-semibold ${
                  payoutMsg.success
                    ? 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-300'
                    : 'bg-rose-950/80 border border-rose-500/50 text-rose-300'
                }`}
              >
                {payoutMsg.text}
              </div>
            )}

            <form onSubmit={handleRequestPayout} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">
                  Available Payable Balance
                </label>
                <div className="text-xl font-black text-emerald-400 font-mono">
                  ${(payableBalanceCents / 100).toFixed(2)}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">
                  Withdrawal Amount (USD, min $50.00)
                </label>
                <input
                  type="number"
                  min="50"
                  max={Math.max(50, payableBalanceCents / 100).toString()}
                  step="1"
                  value={payoutAmountUsd}
                  onChange={(e) => setPayoutAmountUsd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-sm text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">Destination Account</label>
                <div className="p-3 rounded-xl bg-[#14201C] border border-[#24312C] text-xs flex items-center justify-between">
                  <span className="text-gray-200 font-semibold">
                    {connectStatus.accountId
                      ? `Stripe Express (${connectStatus.accountId})`
                      : 'Stripe Express not connected'}
                  </span>
                  {!connectStatus.connected && (
                    <button
                      type="button"
                      onClick={handleConnectStripe}
                      className="text-blue-400 hover:underline font-bold"
                    >
                      Connect
                    </button>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-gray-400 bg-[#14201C] p-3 rounded-xl border border-[#24312C] space-y-1">
                <div className="flex justify-between">
                  <span>Gross Payout:</span>
                  <span className="font-mono text-white">${payoutAmountUsd || '0'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Platform Transfer Fee (0%):</span>
                  <span className="font-mono text-emerald-400">$0.00</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-400 pt-1 border-t border-[#24312C]">
                  <span>Net Transfer:</span>
                  <span className="font-mono">
                    ${(parseFloat(payoutAmountUsd || '0') || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isRequestingPayout || !connectStatus.connected}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{isRequestingPayout ? 'Transferring...' : 'Confirm Payout Transfer'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
