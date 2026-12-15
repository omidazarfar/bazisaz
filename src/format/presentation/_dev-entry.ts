import { compile, compileParts, poseArt, ANIMATION_RECIPES, resolvePalette } from './compile';
import { IDENTITIES } from './identities';
import { THEMES } from './themes';
import { environment, ENVIRONMENT_KINDS } from './environments';
import { rasterArt } from '../../editor/assetIntelligence';
import { presentationCatalogue } from './catalogue';
(window as unknown as { M: unknown }).M = { compile, compileParts, poseArt, ANIMATION_RECIPES, resolvePalette, IDENTITIES, THEMES, environment, ENVIRONMENT_KINDS, rasterArt, presentationCatalogue };
