import type { TextureLibrary } from '../textures';
import type { FormId } from '../types';
import { FORMS } from '../aliens';
import type { CharacterRig } from './helpers';
import { buildBenModel } from './characters';
import { buildDiamondhead, buildFourArms, buildHeatblast, buildWildmutt, buildXLR8 } from './aliensA';
import { buildGhostfreak, buildGreyMatter, buildRipjaws, buildStinkfly, buildUpgrade } from './aliensB';

export function buildAllPlayerRigs(textures: TextureLibrary): Record<FormId, CharacterRig> {
  const rigs: Record<FormId, CharacterRig> = {
    ben: buildBenModel(textures),
    heatblast: buildHeatblast(textures),
    fourarms: buildFourArms(textures),
    xlr8: buildXLR8(textures),
    diamondhead: buildDiamondhead(textures),
    wildmutt: buildWildmutt(textures),
    greymatter: buildGreyMatter(textures),
    upgrade: buildUpgrade(textures),
    stinkfly: buildStinkfly(textures),
    ripjaws: buildRipjaws(textures),
    ghostfreak: buildGhostfreak(textures),
  };

  (Object.keys(rigs) as FormId[]).forEach((id) => {
    const s = FORMS[id].scale;
    rigs[id].root.scale.setScalar(s);
    rigs[id].root.visible = id === 'ben';
  });
  return rigs;
}
