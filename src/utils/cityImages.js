import summerWideAvif from '../img/hero/prague-2560.avif';
import summerWideWebp from '../img/hero/prague-2560.webp';
import summerMidAvif from '../img/hero/prague-1600.avif';
import summerMidWebp from '../img/hero/prague-1600.webp';
import summerPhoneAvif from '../img/hero/prague-mobile.avif';
import summerPhoneWebp from '../img/hero/prague-mobile.webp';
import winterWideAvif from '../img/winter/prague-2560.avif';
import winterWideWebp from '../img/winter/prague-2560.webp';
import winterMidAvif from '../img/winter/prague-1600.avif';
import winterMidWebp from '../img/winter/prague-1600.webp';
import winterPhoneAvif from '../img/winter/prague-mobile.avif';
import winterPhoneWebp from '../img/winter/prague-mobile.webp';
import { isWinter } from './winter';

// Узимку Прага в снігу, решту року літня. Розміри картинок однакові
const city = isWinter
  ? {
      wideAvif: winterWideAvif,
      wideWebp: winterWideWebp,
      midAvif: winterMidAvif,
      midWebp: winterMidWebp,
      phoneAvif: winterPhoneAvif,
      phoneWebp: winterPhoneWebp,
    }
  : {
      wideAvif: summerWideAvif,
      wideWebp: summerWideWebp,
      midAvif: summerMidAvif,
      midWebp: summerMidWebp,
      phoneAvif: summerPhoneAvif,
      phoneWebp: summerPhoneWebp,
    };

export default city;
