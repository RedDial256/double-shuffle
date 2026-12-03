import type { IconSizeToken } from '../../theme';

import type { IconName } from './paths';

/** What `Icon` takes, on every platform. */
export type IconProps = {
  name: IconName;
  size?: IconSizeToken;
  /** A `colors` token. Defaults to `colors.text.primary`. */
  color?: string;
};
