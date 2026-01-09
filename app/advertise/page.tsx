'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Mail,
  Target,
  Users,
  TrendingUp,
  Smartphone,
  Tablet,
  Monitor,
  Tv,
  CheckCircle,
  ArrowRight,
  BarChart3
} from 'lucide-react';

export default function AdvertisePage() {
  const { t } = useLanguage();

  const AD_PLACEMENTS = [
    {
      group: 1,
      title: t.advertise.ad_placements.top_banner,
      position: t.advertise.ad_placements.positions.top,
      description: t.advertise.ad_placements.descriptions.top,
      slots: 3,
      visibility: t.advertise.ad_placements.visibility_levels.high,
      color: 'bg-green-50 border-green-200',
    },
    {
      group: 2,
      title: t.advertise.ad_placements.mid_section,
      position: t.advertise.ad_placements.positions.middle,
      description: t.advertise.ad_placements.descriptions.middle,
      slots: 3,
      visibility: t.advertise.ad_placements.visibility_levels.medium_high,
      color: 'bg-blue-50 border-blue-200',
    },
    {
      group: 3,
      title: t.advertise.ad_placements.bottom_banner,
      position: t.advertise.ad_placements.positions.bottom,
      description: t.advertise.ad_placements.descriptions.bottom,
      slots: 3,
      visibility: t.advertise.ad_placements.visibility_levels.medium,
      color: 'bg-purple-50 border-purple-200',
    },
  ];

  const RESPONSIVE_SPECS = [
    { label: t.advertise.ad_specs.devices.mobile, icon: Smartphone, width: 640, height: 160, breakpoint: '< 640px' },
    { label: t.advertise.ad_specs.devices.small, icon: Tablet, width: 768, height: 192, breakpoint: '≥ 640px' },
    { label: t.advertise.ad_specs.devices.medium, icon: Monitor, width: 1024, height: 224, breakpoint: '≥ 768px' },
    { label: t.advertise.ad_specs.devices.large, icon: Tv, width: 1920, height: 256, breakpoint: '≥ 1024px' },
  ];

  const BENEFITS = [
    {
      icon: Target,
      title: t.advertise.benefits.targeted_audience,
      description: t.advertise.benefits.targeted_audience_desc,
    },
    {
      icon: Users,
      title: t.advertise.benefits.engaged_community,
      description: t.advertise.benefits.engaged_community_desc,
    },
    {
      icon: TrendingUp,
      title: t.advertise.benefits.flexible_scheduling,
      description: t.advertise.benefits.flexible_scheduling_desc,
    },
    {
      icon: BarChart3,
      title: t.advertise.benefits.premium_placement,
      description: t.advertise.benefits.premium_placement_desc,
    },
  ];

  const HOW_IT_WORKS_STEPS = [
    { step: 1, title: t.advertise.how_it_works.steps.contact_us, description: t.advertise.how_it_works.steps.contact_us_desc },
    { step: 2, title: t.advertise.how_it_works.steps.choose_slot, description: t.advertise.how_it_works.steps.choose_slot_desc },
    { step: 3, title: t.advertise.how_it_works.steps.submit_ads, description: t.advertise.how_it_works.steps.submit_ads_desc },
    { step: 4, title: t.advertise.how_it_works.steps.go_live, description: t.advertise.how_it_works.steps.go_live_desc },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0C032B] via-[#1a0b3f] to-[#0C032B] text-white">
      <Navbar />

      <div className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-[#00B2BF] to-[#00E5D0] bg-clip-text text-transparent">
            {t.advertise.page_title}
          </h1>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            {t.advertise.hero_description}
          </p>
          <Button
            size="lg"
            className="bg-[#00B2BF] hover:bg-[#00B2BF]/90 text-white"
            onClick={() => window.location.href = 'mailto:info@netbadelapp.com?subject=Advertising Inquiry'}
          >
            <Mail className="mr-2 h-5 w-5" />
            {t.advertise.get_started_button}
          </Button>
        </div>

        {/* Benefits Section */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-10 text-[#00B2BF]">
            {t.advertise.why_advertise}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {BENEFITS.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="bg-[#00B2BF]/20 p-3 rounded-lg">
                        <Icon className="h-6 w-6 text-[#00B2BF]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-2 text-[#00B2BF]">{benefit.title}</h3>
                        <p className="text-gray-300 text-sm">{benefit.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Ad Placements Section */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-4 text-[#00B2BF]">
            {t.advertise.ad_placements.title}
          </h2>
          <p className="text-center text-gray-300 mb-10">
            {t.advertise.ad_placements.subtitle}
          </p>

          <div className="space-y-6">
            {AD_PLACEMENTS.map((placement) => (
              <Card key={placement.group} className={`${placement.color} border-2`}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-[#00B2BF]">
                    <span className="flex items-center gap-2">
                      <span className="bg-white text-[#0C032B] rounded-full w-8 h-8 flex items-center justify-center font-bold">
                        {placement.group}
                      </span>
                      {placement.title}
                    </span>
                    <span className="text-sm font-normal bg-white/50 px-3 py-1 rounded-full">
                      {placement.slots} {t.advertise.ad_placements.slots_available}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-gray-800">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="font-semibold mb-1 text-[#00B2BF]">{t.advertise.ad_placements.position}</p>
                      <p className="text-sm">{placement.position}</p>
                    </div>
                    <div>
                      <p className="font-semibold mb-1 text-[#00B2BF]">{t.advertise.ad_placements.visibility}</p>
                      <p className="text-sm">{placement.visibility}</p>
                    </div>
                    <div>
                      <p className="font-semibold mb-1 text-[#00B2BF]">{t.advertise.ad_placements.description}</p>
                      <p className="text-sm">{placement.description}</p>
                    </div>
                  </div>

                  {/* Visual representation of slots */}
                  <div className="mt-4 flex gap-2">
                    {[1, 2, 3].map((slot) => (
                      <div
                        key={slot}
                        className="flex-1 bg-white/50 border-2 border-dashed border-gray-400 rounded-lg p-4 text-center"
                      >
                        <p className="text-xs font-semibold text-gray-600">{t.advertise.ad_placements.slot} {slot}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Technical Specifications */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-4 text-[#00B2BF]">
            {t.advertise.ad_specs.title}
          </h2>
          <p className="text-center text-gray-300 mb-10">
            {t.advertise.ad_specs.subtitle}
          </p>

          <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {RESPONSIVE_SPECS.map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div key={spec.label} className="text-center">
                      <div className="bg-[#00B2BF]/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Icon className="h-8 w-8 text-[#00B2BF]" />
                      </div>
                      <h3 className="font-semibold text-lg mb-2 text-[#00B2BF]">{spec.label}</h3>
                      <p className="text-sm text-gray-300 mb-1">{spec.breakpoint}</p>
                      <p className="text-sm text-[#00B2BF] font-mono">
                        {spec.width} × {spec.height}px
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 p-4 bg-[#00B2BF]/10 border border-[#00B2BF]/30 rounded-lg">
                <h4 className="font-semibold mb-3 flex items-center gap-2 text-[#00B2BF]">
                  <CheckCircle className="h-5 w-5 text-[#00B2BF]" />
                  {t.advertise.ad_specs.requirements}
                </h4>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li>• {t.advertise.ad_specs.requirement_items.high_quality}</li>
                  <li>• {t.advertise.ad_specs.requirement_items.separate_images}</li>
                  <li>• {t.advertise.ad_specs.requirement_items.clear_cta}</li>
                  <li>• {t.advertise.ad_specs.requirement_items.family_friendly}</li>
                  <li>• {t.advertise.ad_specs.requirement_items.clickable_link}</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* How It Works Section */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-10 text-[#00B2BF]">
            {t.advertise.how_it_works.title}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div key={item.step} className="text-center">
                <div className="bg-[#00B2BF] text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  {item.step}
                </div>
                <h3 className="font-semibold text-lg mb-2 text-[#00B2BF]">{item.title}</h3>
                <p className="text-sm text-gray-300">{item.description}</p>
                {item.step < 4 && (
                  <ArrowRight className="h-6 w-6 text-[#00B2BF] mx-auto mt-4 hidden md:block rotate-90 md:rotate-0" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <Card className="bg-gradient-to-r from-[#00B2BF] to-[#00E5D0] border-0">
          <CardContent className="p-12 text-center">
            <h2 className="text-3xl font-bold mb-4 text-white">
              {t.advertise.cta.title}
            </h2>
            <p className="text-white/90 mb-8 text-lg max-w-2xl mx-auto">
              {t.advertise.cta.description}
            </p>

            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 mb-8 max-w-md mx-auto">
              <div className="flex items-center justify-center gap-3 mb-3">
                <Mail className="h-6 w-6 text-white" />
                <p className="font-semibold text-white text-lg">{t.advertise.cta.contact_email}</p>
              </div>
              <a
                href="mailto:info@netbadelapp.com?subject=Advertising Inquiry"
                className="text-2xl font-bold text-white hover:text-white/80 transition-colors"
              >
                info@netbadelapp.com
              </a>
            </div>

            <Button
              size="lg"
              className="bg-white text-[#00B2BF] hover:bg-white/90"
              onClick={() => window.location.href = 'mailto:info@netbadelapp.com?subject=Advertising Inquiry'}
            >
              <Mail className="mr-2 h-5 w-5" />
              {t.advertise.cta.send_email_button}
            </Button>

            <p className="text-white/80 text-sm mt-6">
              {t.advertise.cta.response_time}
            </p>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
}
