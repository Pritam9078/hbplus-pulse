import { useWindowDimensions } from 'react-native';
import { breakpoints } from '../theme';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= breakpoints.desktop;
  const isTablet = width >= breakpoints.tablet && width < breakpoints.desktop;
  const isMobile = width < breakpoints.tablet;

  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isCompact: width < breakpoints.desktop,
  };
}
