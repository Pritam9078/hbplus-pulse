import React, { useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { CtaFooterSection } from './CtaFooterSection';
import { FullDashboardPreviewSection } from './FullDashboardPreviewSection';
import { HeroSection } from './HeroSection';
import { LandingNavbar } from './LandingNavbar';
import { type LandingSectionId } from './landingData';
import { PlatformOverviewSection } from './PlatformOverviewSection';
import { RoleWorkspacesSection } from './RoleWorkspacesSection';
import { SecuritySection } from './SecuritySection';
import { WorkflowTimelineSection } from './WorkflowTimelineSection';

export function LandingPage() {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionOffsets = useRef<Record<LandingSectionId, number>>({
    home: 0,
    platform: 0,
    features: 0,
    'how-it-works': 0,
    about: 0,
  });
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<LandingSectionId>('home');

  const recordOffset = (id: LandingSectionId) => (y: number) => {
    sectionOffsets.current[id] = y;
  };

  const handleNavigateSection = (id: LandingSectionId) => {
    setActiveSection(id);
    const targetY = id === 'home' ? 0 : Math.max(0, sectionOffsets.current[id] - 12);
    scrollRef.current?.scrollTo({ y: targetY, animated: true });
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const nextScrolled = y > 16;
    if (nextScrolled !== scrolled) {
      setScrolled(nextScrolled);
    }

    const offsetMap = sectionOffsets.current;
    const checkY = y + 140;
    if (checkY >= offsetMap.about && offsetMap.about > 0) {
      if (activeSection !== 'about') setActiveSection('about');
    } else if (checkY >= offsetMap['how-it-works'] && offsetMap['how-it-works'] > 0) {
      if (activeSection !== 'how-it-works') setActiveSection('how-it-works');
    } else if (checkY >= offsetMap.features && offsetMap.features > 0) {
      if (activeSection !== 'features') setActiveSection('features');
    } else if (checkY >= offsetMap.platform && offsetMap.platform > 0) {
      if (activeSection !== 'platform') setActiveSection('platform');
    } else if (activeSection !== 'home') {
      setActiveSection('home');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.root}>
        <LandingNavbar
          scrolled={scrolled}
          activeSection={activeSection}
          onNavigateSection={handleNavigateSection}
        />

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <HeroSection
            onLayoutY={recordOffset('home')}
            onExplorePlatform={() => handleNavigateSection('platform')}
          />

          <PlatformOverviewSection onLayoutY={recordOffset('platform')} />

          <RoleWorkspacesSection onLayoutY={recordOffset('features')} />

          <WorkflowTimelineSection onLayoutY={recordOffset('how-it-works')} />

          <SecuritySection onLayoutY={recordOffset('about')} />

          <FullDashboardPreviewSection />

          <CtaFooterSection onNavigateSection={handleNavigateSection} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
