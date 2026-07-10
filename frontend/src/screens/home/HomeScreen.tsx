import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Svg, Path, Defs, LinearGradient, Stop, Rect, G } from 'react-native-svg';
import GuitarStar from '../../assets/images/guitarSTAR-3.svg';
import { songService } from '../../api/songService';
import { learningService } from '../../api/learningService';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { resolveCoverUrl } from '../../utils/coverUrl';
import { useAuthStore } from '../../store/authStore';
import type { HomeStackParamList } from '../../types/navigation';
import type { UserSong } from '../../types/models';
import type { UserProgressSummary } from '../../types/learningModels';

type Nav = NativeStackNavigationProp<HomeStackParamList, 'Home'>;

// ── Button icons ──────────────────────────────────────────────────────────────

function TunerIcon({ color, size = 18 }: { color: string; size?: number }) {
  const w = size * (42.002441 / 17.997681);
  return (
    <Svg width={w} height={size} viewBox="0 0 42.002441 17.997681">
      <Path fill={color} d="m 3.9856252,17.895389 c -0.2578,-0.0488 -0.7852,-0.24041 -1.1719,-0.42579 -1.3531,-0.64862 -2.4467,-2.07474 -2.7117,-3.53641 -0.1361,-0.75085 -0.1361,-9.1053295 0,-9.8561795 0.3486,-1.9225 2.0486,-3.62254004 3.9711,-3.97106004 0.7793,-0.14127 33.0768998,-0.14127 33.8561998,0 1.9225,0.34852 3.6225,2.04856004 3.9711,3.97106004 0.1361,0.75085 0.1361,9.1053295 0,9.8561795 -0.3486,1.9225 -2.0486,3.62254 -3.9711,3.97106 -0.7181,0.13018 -33.2541998,0.12168 -33.9436998,-0.009 z m 33.7301998,-1.99846 c 1.1383,-0.29648 1.8805,-1.03809 2.1766,-2.17469 0.1141,-0.43817 0.1401,-1.31192 0.1401,-4.7171395 0,-3.39651 -0.026,-4.27962 -0.1395,-4.71464 -0.3077,-1.18157 -1.1409,-1.97327 -2.3372,-2.22102 -0.3256,-0.0674 -5.6568,-0.0908 -16.8358,-0.0737 -15.8926998,0.0243 -16.3727998,0.0301 -16.8281998,0.20553 -0.6261,0.24118 -1.4553,1.07153 -1.692,1.69444 -0.1639,0.43137 -0.1805,0.81547 -0.2084,4.81554 -0.032,4.5315895 0,4.9933995 0.3663,5.6921595 0.3938,0.74745 1.161,1.3273 2.0259,1.53115 0.1962,0.0462 7.5337998,0.0871 16.5744998,0.0924 14.0764,0.008 16.2933,-0.009 16.7577,-0.13 z m -31.3958998,-2.24183 -0.3187,-0.31875 v -2.68125 c 0,-2.5541295 -0.01,-2.6812495 -0.1749,-2.6812495 -0.2692,0 -0.6438,-0.3431 -0.7604,-0.69655 -0.159,-0.48154 0.069,-0.95584 0.5571,-1.161 l 0.3763,-0.15808 9e-4,-0.64218 c 9e-4,-0.60477 0.02,-0.66076 0.3197,-0.96094 0.2608,-0.26075 0.3901,-0.31875 0.7104,-0.31875 0.3078,0 0.4502,0.0586 0.6656,0.27404 0.2542,0.25415 0.274,0.32505 0.274,0.97692 0,0.69794 0,0.70331 0.2695,0.76208 0.3813,0.0837 0.6749,0.436 0.7346,0.88138 0.046,0.34352 0.018,0.41459 -0.2796,0.71234 -0.1819,0.18191 -0.4193,0.33074 -0.5276,0.33074 -0.1955,0 -0.1968,0.0192 -0.1968,2.7259595 v 2.72596 l -0.2741,0.27404 c -0.2154,0.21541 -0.3578,0.27404 -0.6656,0.27404 -0.3203,0 -0.4496,-0.058 -0.7104,-0.31875 z m 5.1297998,0.16587 c -0.3044,-0.21318 -0.4797,-0.68736 -0.4797,-1.29723 0,-0.41292 -0.031,-0.51864 -0.1501,-0.51864 -0.082,0 -0.2934,-0.14344 -0.4687,-0.31875 -0.2608,-0.26075 -0.3187,-0.39 -0.3187,-0.71034 0,-0.3078 0.059,-0.45021 0.274,-0.66562 0.1507,-0.15072 0.3616,-0.27404 0.4687,-0.27404 0.1924,0 0.1948,-0.0312 0.1948,-2.5342595 0,-2.71896 0.041,-3.00597 0.4797,-3.31286 0.12,-0.0841 0.3682,-0.15288 0.5515,-0.15288 0.1833,0 0.4315,0.0688 0.5515,0.15288 0.4382,0.30689 0.4798,0.5939 0.4798,3.31286 0,2.5030495 0,2.5342595 0.1947,2.5342595 0.1071,0 0.318,0.12332 0.4687,0.27404 0.2154,0.21541 0.2741,0.35782 0.2741,0.66562 0,0.32034 -0.058,0.44959 -0.3188,0.71034 -0.1753,0.17531 -0.3862,0.31875 -0.4687,0.31875 -0.1195,0 -0.15,0.10572 -0.15,0.51864 0,0.93021 -0.3698,1.45011 -1.0313,1.45011 -0.1833,0 -0.4315,-0.0688 -0.5515,-0.15288 z m 4.8568,-0.12116 -0.274,-0.27404 v -1.68744 -1.68744 l -0.3354,-0.1106795 c -0.3714,-0.12258 -0.6952,-0.55809 -0.6952,-0.93511 0,-0.37702 0.3238,-0.81253 0.6952,-0.93511 l 0.3354,-0.11068 v -1.68744 -1.68744 l 0.274,-0.27404 c 0.3822,-0.38218 0.914,-0.38247 1.3417,-7.5e-4 l 0.3061,0.2733 0.047,1.71889 c 0.045,1.66065 0.054,1.71984 0.2449,1.74714 0.1089,0.0156 0.3151,0.15043 0.4581,0.29973 0.3632,0.37905 0.3632,0.93371 0,1.31277 -0.143,0.1493 -0.3492,0.28418 -0.4581,0.29972 -0.1913,0.0273 -0.1996,0.0865 -0.2449,1.7471495 l -0.047,1.71888 -0.3061,0.27331 c -0.4277,0.38173 -0.9595,0.38144 -1.3417,-7.5e-4 z m 15.3353,0.099 c -1.6791,-0.48249 -3.0301,-1.85936 -3.4658,-3.53203 -0.1836,-0.7049895 -0.1836,-1.8184695 0,-2.5234595 0.4421,-1.69752 1.8659,-3.12132 3.5635,-3.56347 0.705,-0.18363 1.8184,-0.18363 2.5234,0 1.7078,0.44482 3.1167,1.85949 3.5585,3.57311 0.082,0.31681 0.1486,0.88026 0.1486,1.25209 0,1.3481495 -0.5033,2.5657495 -1.4532,3.5156095 -0.9696,0.96957 -2.1799,1.45912 -3.576,1.44646 -0.4051,-0.004 -0.9896,-0.0794 -1.299,-0.16831 z m 2.625,-2.08247 c 0.5931,-0.28142 1.1577,-0.84314 1.4531,-1.44567 0.1891,-0.3857695 0.2298,-0.6097895 0.2298,-1.2656195 0,-0.65583 -0.041,-0.87985 -0.2298,-1.26563 -0.2931,-0.59767 -0.8554,-1.16001 -1.4531,-1.45305 -0.3858,-0.18915 -0.6098,-0.22983 -1.2656,-0.22983 -0.6558,0 -0.8798,0.0407 -1.2656,0.22983 -0.9754,0.47822 -1.6248,1.42756 -1.7121,2.50272 -0.1096,1.3501895 0.7104,2.5818895 2.0407,3.0652695 0.5917,0.21498 1.5907,0.15238 2.2026,-0.13802 z m -1.5884,-0.2009 c -0.095,-0.13486 -0.1459,-0.41595 -0.1459,-0.79688 0,-0.46351 0.04,-0.62834 0.1875,-0.7760095 0.2335,-0.23355 0.4864,-0.23944 0.6885,-0.0161 0.2142,0.2366895 0.2199,1.4379195 0.01,1.6499895 -0.2115,0.21144 -0.5678,0.18197 -0.738,-0.061 z" />
    </Svg>
  );
}

function NotaMusicaIcon({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Path fill={color} d="m 7.2766557,44.909445 c -3.3358,-0.33465 -6.0879,-2.64502 -7.02990004,-5.90162 -0.3084,-1.06633 -0.3259,-1.87315 -0.063,-2.88998 0.3848,-1.486155 1.09500004,-2.718635 2.17380004,-3.772085 0.8075,-0.78865 1.1495,-1.03847 2.0379,-1.48888 1.2598,-0.63867 1.9268,-0.80282 3.4852,-0.85771 1.7562,-0.0619 3.0849003,0.12823 4.3857003,0.6274 0.112,0.043 0.1373,-2.23772 0.1595,-14.338519 0.025,-13.7872295 0.034,-14.4070155 0.2081,-14.8054035 0.1,-0.228687 0.3921,-0.60491196 0.6492,-0.83605496 0.8222,-0.739242 1.638,-0.828921 3.1768,-0.349231 4.0412,1.25979096 7.4551,4.17256696 9.3162,7.94873896 1.0478,2.1258505 1.5877,4.2422205 1.6069,6.2988305 0.01,0.9791 -0.017,1.17396 -0.2022,1.52033 -0.3084,0.57624 -0.9136,1.08079 -1.5082,1.25736 -0.6387,0.18967 -0.8027,0.18956 -1.4445,-0.001 -0.5968,-0.17722 -1.2691,-0.74459 -1.53,-1.29128 -0.1099,-0.23004 -0.2017,-0.75425 -0.2514,-1.43573 -0.043,-0.59036 -0.1261,-1.31546 -0.1844,-1.61132 -0.3905,-1.9828 -1.4875,-3.9665805 -2.9498,-5.3344205 -0.5451,-0.509943 -1.6259,-1.307039 -1.7722,-1.307039 -0.03,0 -0.066,7.1520995 -0.081,15.8935585 l -0.027,15.893555 -0.2697,0.8601 c -0.1484,0.47306 -0.3852,1.0883 -0.5262,1.36719 -1.1335,2.2411 -3.0832,3.80693 -5.4362,4.36576 -0.885,0.21019 -2.7904003,0.30122 -3.9241003,0.18748 z" />
    </Svg>
  );
}

function LogoGuitarraIcon({ color, size = 18 }: { color: string; size?: number }) {
  const w = size * (52.040771 / 50.067406);
  return (
    <Svg width={w} height={size} viewBox="0 0 52.040771 50.067406">
      <G transform="translate(-121.32143,-11.410248)">
        <Path fill={color} d="m 157.14707,24.620453 4.9584,-5.819368 0.06,-1.276963 c 0.0682,-1.452205 0.0891,-1.497307 0.97843,-2.106748 0.3091,-0.211826 0.55944,-0.423875 0.5563,-0.47122 -0.003,-0.04734 -0.17322,-0.244573 -0.37799,-0.438284 -0.42884,-0.405709 -0.47342,-0.607948 -0.21835,-0.99046 0.13456,-0.2018 0.27185,-0.280792 0.52215,-0.300457 0.26751,-0.02102 0.4469,0.05896 0.84498,0.376699 0.27796,0.221856 0.53821,0.400797 0.57834,0.397645 0.0401,-0.0031 0.31988,-0.186296 0.62168,-0.406984 l 0.54871,-0.401253 -0.37146,-0.351428 c -0.63461,-0.600369 -0.50842,-1.324725 0.24105,-1.383606 0.26314,-0.02067 0.43446,0.06064 0.83143,0.394598 l 0.49997,0.420635 0.63325,-0.386588 c 0.57619,-0.35175 0.7087,-0.392295 1.47036,-0.449926 0.97817,-0.07404 1.52555,0.09233 2.23299,0.678599 0.64632,0.535623 1.00913,1.253761 1.07831,2.134441 0.0498,0.633113 0.0208,0.802213 -0.24682,1.443007 l -0.30318,0.725855 0.52905,0.478101 c 0.60543,0.547147 0.68918,0.847441 0.34776,1.247074 -0.30852,0.361131 -0.64282,0.356805 -1.12497,-0.01456 -0.22332,-0.171996 -0.42857,-0.31095 -0.45612,-0.308785 -0.0276,0.0021 -0.19035,0.287852 -0.36178,0.634863 l -0.31169,0.630927 0.41656,0.370076 c 0.71944,0.639164 0.82492,0.941881 0.47216,1.354809 -0.32177,0.376626 -0.68124,0.367252 -1.15783,-0.03019 -0.21869,-0.18238 -0.41202,-0.311194 -0.4296,-0.286254 -0.0176,0.02494 -0.21153,0.381456 -0.43099,0.792257 -0.21947,0.410804 -0.49527,0.795893 -0.61291,0.855757 -0.11763,0.05987 -0.7369,0.219187 -1.37615,0.354051 l -1.16229,0.245205 -4.94058,5.781557 c -2.85979,3.836192 -6.11758,7.315664 -8.97379,10.501889 -3.49252,1.654051 -3.01303,1.886879 -5.65349,1.95887 -1.60869,-1.381736 -1.92689,-1.69838 -1.94556,-1.936128 -0.0191,-0.242757 0.42163,-0.804901 3.02043,-3.852666 3.74188,-4.212987 3.7614,-4.108116 9.01329,-10.565048 z m -7.18292,15.368243 0.71707,-0.844351 -1.15713,-0.991678 -1.15714,-0.991675 -0.74622,0.86886 -0.74619,0.868861 1.13338,0.971322 c 0.62336,0.534229 1.15718,0.969454 1.18627,0.967169 0.0292,-0.0023 0.37558,-0.384115 0.76996,-0.848508 z m 2.25463,-2.639084 0.53553,-0.633556 -1.1564,-0.991048 -1.1564,-0.99105 -0.56655,0.657188 -0.56655,0.657188 1.13375,0.971632 c 0.62357,0.534398 1.1579,0.969736 1.18742,0.967416 0.0296,-0.0024 0.29465,-0.289316 0.5892,-0.63777 z m 2.09799,-2.455537 0.56009,-0.661555 -1.15959,-0.987562 -1.15961,-0.987562 -0.58766,0.68168 -0.58766,0.681684 1.13375,0.971632 c 0.62356,0.534398 1.15779,0.969744 1.18717,0.967436 0.0295,-0.0023 0.30547,-0.301898 0.61351,-0.665753 z m 1.47587,-4.074441 -1.16203,-0.992732 -0.56254,0.658474 -0.56255,0.658472 1.15754,0.992014 1.15752,0.992014 0.56703,-0.657754 0.56704,-0.657754 z m 2.68651,-0.797866 0.57462,-0.678714 -1.09798,-0.954035 c -0.60389,-0.524717 -1.14412,-0.950408 -1.2005,-0.945979 -0.0564,0.0045 -0.34351,0.293155 -0.63806,0.64161 l -0.53553,0.633555 1.15692,0.991492 c 0.6363,0.545321 1.15895,0.991333 1.16141,0.991139 0.002,-1.57e-4 0.26308,-0.305775 0.57912,-0.679068 z m 2.11752,-2.478567 0.52755,-0.624121 -0.23004,-0.249462 c -0.66229,-0.718198 0.11786,-1.629541 0.93087,-1.087408 l 0.28351,0.189056 0.5539,-0.648348 0.55388,-0.648347 -1.15839,-0.992771 -1.15842,-0.992768 -1.60165,1.872565 -1.60165,1.872567 1.13278,0.970795 c 0.62302,0.533939 1.15692,0.968901 1.18643,0.966582 0.0296,-0.0024 0.29106,-0.285071 0.58123,-0.62834 z m 4.08474,-4.781079 c 0.2622,-0.30306 0.4731,-0.597347 0.46864,-0.653969 -0.72963,-0.762478 -1.36718,-1.260048 -2.22259,-1.988322 l -0.54279,0.628645 -0.54281,0.628647 1.13389,0.971741 c 0.62363,0.534459 1.15527,0.970063 1.18139,0.96801 0.0262,-0.0021 0.26206,-0.251691 0.52427,-0.554752 z" />
        <Path fill={color} d="m 134.13912,60.926132 c -0.11647,-0.301711 -0.12274,-0.862842 -0.0422,-3.760193 0.0521,-1.873076 0.10462,-3.802421 0.11685,-4.287431 0.0247,-0.982646 -0.0421,-1.311965 -0.3147,-1.550408 -0.1018,-0.08907 -1.00581,-0.580911 -2.0088,-1.093055 -2.9518,-1.507165 -10.05134,-5.205144 -10.25811,-5.343209 -0.37434,-0.250005 -0.41717,-0.777151 -0.0919,-1.13154 0.2749,-0.299471 0.0888,-0.259351 9.40007,-2.022958 2.87792,-0.54507 3.63038,-0.714849 3.80191,-0.857804 0.12295,-0.102461 0.57154,-0.752264 1.05515,-1.528356 1.69459,-2.719477 2.81875,-4.784637 4.25037,-7.808275 0.91106,-1.924049 1.00601,-2.053025 1.4461,-1.961119 0.33448,0.06983 0.49588,0.303987 1.29332,1.87675 1.78432,3.519053 3.53731,6.961987 3.87425,7.609173 0.15663,0.300894 0.3151,0.508529 0.42552,0.557581 0.11058,0.04911 2.30449,-0.135635 5.91096,-0.497885 8.51816,-0.855598 8.21016,-0.830246 8.50348,-0.699963 0.3693,0.16404 0.52623,0.516396 0.38031,0.853969 -0.0535,0.12256 -1.8679,1.99833 -4.27866,4.421846 -2.5637,2.577306 -4.226,4.29761 -4.28841,4.438114 -0.0904,0.203518 -0.0231,0.492831 0.5999,2.561881 1.51075,5.020862 2.40203,8.304288 2.44401,9.003693 0.0415,0.690985 -0.3064,1.129533 -0.91176,1.14914 -0.56337,0.01825 -1.3566,-0.345166 -9.46617,-4.33696 -0.99946,-0.491944 -1.93142,-0.921895 -2.07089,-0.955573 -0.32152,-0.07738 -0.39313,-0.03831 -2.38672,1.300607 -2.21351,1.486636 -4.2075,2.898668 -5.32391,3.770078 -1.11188,0.867889 -1.26411,0.939118 -1.64518,0.769856 -0.23282,-0.103424 -0.29998,-0.180819 -0.4147,-0.478044 z" />
      </G>
    </Svg>
  );
}

// ── Action button ─────────────────────────────────────────────────────────────

function ActionButton({ bg, fg, label, onPress, borderRadius, icon }: {
  bg: string; fg: string; label: string;
  onPress: () => void;
  borderRadius: object;
  icon: React.ReactNode;
}) {
  return (
    <TouchableOpacity
      style={[styles.actionBtn, { backgroundColor: bg, shadowColor: bg }, borderRadius]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Text style={[styles.actionBtnLabel, { color: fg }]}>{label}</Text>
      {icon}
    </TouchableOpacity>
  );
}

// ── Song card ─────────────────────────────────────────────────────────────────

type SongCardProps = { title: string; artist: string; grad: string[]; coverUrl?: string | null; onPress: () => void };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SongCard: React.FC<SongCardProps> = ({ title, artist, grad, coverUrl, onPress }: SongCardProps) => {
  return (
    <TouchableOpacity style={styles.songCard} onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.songCover, { backgroundColor: grad[0] }]}>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill as any} resizeMode="cover" />
        ) : (
          <Svg style={StyleSheet.absoluteFill as any} viewBox="0 0 132 132">
            <Defs>
              <LinearGradient id={`sg${title}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor={grad[0]} />
                <Stop offset="100%" stopColor={grad[1]} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="132" height="132" fill={`url(#sg${title})`} />
          </Svg>
        )}
        <View style={styles.songPlayBtn}>
          <Svg width={9} height={11} viewBox="0 0 11 13">
            <Path d="M0 0 L11 6.5 L0 13 Z" fill="#F2E6C2" />
          </Svg>
        </View>
      </View>
      <Text style={styles.songTitle} numberOfLines={1}>{title}</Text>
      <Text style={styles.songArtist} numberOfLines={1}>{artist}</Text>
    </TouchableOpacity>
  );
}

// ── Progress card assets ──────────────────────────────────────────────────────

const PROGRE_PATH =
  'm 103.28476,97.706644 c -0.94358,-0.55611 -4.801957,-3.01153 -8.574187,-5.4565 -7.36515,-4.77371 -8.10303,-5.17406 -9.5364,-5.17406 -0.51363,0 -6.55988,0.88355 -13.43611,1.96343 -19.972198,3.13655 -18.347966,2.9303 -19.115456,2.42742 -1.286314,-0.84283 -1.508036,-0.52211 6.935433,-10.03197 3.12402,-3.51858 5.855763,-6.73476 6.070553,-7.14707 0.30284,-0.58136 0.32723,-0.93118 0.10863,-1.55826 -0.7521,-2.15747 -6.146937,-10.75217 -10.483611,-16.70179 -0.938475,-1.28752 -1.706318,-2.49517 -1.706318,-2.68367 0,-0.92675 0.274443,-0.87275 15.908059,3.13052 6.0573,1.55108 11.44084,2.82015 11.96341,2.82015 1.1108,0 1.83059,-0.57682 12.21291,-9.78693 3.63802,-3.22728 6.950057,-6.04363 7.360087,-6.25856 0.98428,-0.51595 1.73985,-0.37464 2.32634,0.43507 0.29604,0.40872 1.20223,3.94703 2.37167,9.26042 1.04092,4.72942 2.07242,9.05001 2.29222,9.60131 0.22204,0.55689 0.71254,1.16415 1.10371,1.36644 0.38724,0.20024 4.45037,1.79101 9.02919,3.53504 17.83247,6.79221 19.32309,7.47228 18.88434,8.61566 -0.28708,0.74812 -1.78734,1.06808 -19.42277,4.14231 -4.29287,0.74834 -8.10287,1.50061 -8.46667,1.67171 -0.38628,0.18168 -0.78639,0.69488 -0.96176,1.23359 -0.33047,1.01512 -0.80386,6.43891 -1.02458,11.7389 -0.0781,1.87446 -0.20588,3.51157 -0.28403,3.63802 -0.32958,0.53327 -1.91588,0.18466 -3.55466,-0.78118 z';

const FLECHA_PATH =
  'm 395.09967,44.14731 c -0.60091,-0.06835 -0.95881,-0.181733 -1.5693,-0.497162 -1.4296,-0.738657 -2.29546,-2.298412 -2.19909,-3.961418 0.0432,-0.744848 0.22693,-1.361491 0.57642,-1.934226 0.14194,-0.232609 1.1715,-1.496997 2.28792,-2.809751 1.11641,-1.312754 2.02985,-2.419197 2.02985,-2.458762 0,-0.05006 -2.68634,-0.07194 -8.83247,-0.07194 -6.10833,0 -8.94397,-0.02294 -9.19403,-0.07438 -0.60601,-0.124662 -1.43838,-0.566776 -1.9262,-1.023109 -0.5679,-0.531239 -0.90125,-1.039474 -1.15779,-1.765172 -0.18354,-0.519222 -0.20608,-0.668774 -0.20608,-1.367619 0,-0.698845 0.0225,-0.848397 0.20608,-1.367619 0.25654,-0.725698 0.58989,-1.233933 1.15779,-1.765172 0.48782,-0.456332 1.32019,-0.898447 1.9262,-1.023109 0.25011,-0.05145 3.09677,-0.07438 9.23384,-0.07438 4.87974,0 8.86203,-0.02465 8.84952,-0.05478 -0.0125,-0.03013 -0.94386,-1.136962 -2.06966,-2.459633 -1.1258,-1.322671 -2.16303,-2.59478 -2.30497,-2.826909 -0.3493,-0.571258 -0.53323,-1.188165 -0.57642,-1.933354 -0.11774,-2.031758 1.18741,-3.829588 3.167,-4.362489 0.53496,-0.144011 1.57571,-0.142627 2.13657,0.0028 0.58017,0.150477 1.28957,0.526822 1.71638,0.910564 0.26911,0.241951 9.46625,11.003211 10.50629,12.293053 0.60199,0.746581 0.90256,1.63274 0.90256,2.660981 0,1.027589 -0.29712,1.903287 -0.90376,2.663584 -0.92506,1.159384 -10.23563,12.048184 -10.52226,12.305894 -0.40002,0.359646 -1.28408,0.809464 -1.80156,0.91664 -0.50439,0.104467 -0.97258,0.129762 -1.43283,0.07741 z';

const AView = Animated.View as any;
const AText = Animated.Text as any;

const BTN_W  = 148;
const ARROW_W = 20;

function ContinueButton({ onPress }: { onPress: () => void }) {
  const anim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () =>
    Animated.timing(anim, { toValue: 1, duration: 200, useNativeDriver: true }).start();

  const handlePressOut = () => {
    Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    onPress();
  };

  const textOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  // arrow starts at right:14; center = BTN_W/2 - ARROW_W/2; move left by the difference
  const arrowX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -((BTN_W - 14 - ARROW_W) - (BTN_W / 2 - ARROW_W / 2))],
  });
  const shift = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 4] });

  return (
    <TouchableOpacity onPressIn={handlePressIn} onPressOut={handlePressOut} activeOpacity={1}>
      <View style={styles.continueBtnWrap}>
        <View style={styles.continueBtnShadow} />
        <AView style={[styles.continueBtn, { transform: [{ translateX: shift }, { translateY: shift }] }]}>
          <AText style={[styles.continueBtnText, { opacity: textOpacity }]}>Continúa</AText>
          <AView style={[styles.continueBtnArrow, { transform: [{ translateX: arrowX }] }]}>
            <Svg width={ARROW_W} height={18} viewBox="0 0 34.851166 31.964487">
              <G transform="translate(-374.90891,-12.209181)">
                <Path fill="#F2B263" d={FLECHA_PATH} />
              </G>
            </Svg>
          </AView>
        </AView>
      </View>
    </TouchableOpacity>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export function HomeScreen() {
  const nav = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const [songs, setSongs] = useState<UserSong[]>([]);
  const [progress, setProgress] = useState<UserProgressSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        try { await songService.refreshCovers(); } catch { /* non-critical */ }
        try { const data = await songService.getMySongs(); setSongs(data); } catch { /* ignore */ }
        try {
          const data = await learningService.getProgress();
          setProgress(data);
        } catch { /* non-critical */ }
      };
      load();
    }, []),
  );

  const handleContinue = useCallback(async () => {
    try {
      if (progress?.current_lesson_slug && progress?.current_level_slug) {
        (nav as any).getParent()?.navigate('LearningTab', {
          screen: 'Lesson',
          params: {
            lessonSlug: progress.current_lesson_slug,
            levelSlug: progress.current_level_slug,
          },
        });
        return;
      }
      const levels = await learningService.getLevels();
      const activeLevel =
        levels.find(l => l.status === 'in_progress') ??
        levels.find(l => l.status === 'not_started') ??
        levels[0];
      if (!activeLevel) {
        (nav as any).getParent()?.navigate('LearningTab');
        return;
      }
      const lessons = await learningService.getLevelLessons(activeLevel.slug);
      const target =
        lessons.find(l => l.status === 'in_progress') ??
        lessons.find(l => l.status === 'not_started') ??
        lessons[0];
      if (target) {
        (nav as any).getParent()?.navigate('LearningTab', {
          screen: 'Lesson',
          params: { lessonSlug: target.slug, levelSlug: activeLevel.slug },
        });
      } else {
        (nav as any).getParent()?.navigate('LearningTab');
      }
    } catch {
      (nav as any).getParent()?.navigate('LearningTab');
    }
  }, [nav, progress]);

  const displayName = user?.email ?? 'Guitarrista';
  const levelLabel = progress
    ? `Nivel ${progress.current_level_order ?? 1} · ${progress.streak_days} días en racha`
    : 'Nivel 1';
  const levelText = progress
    ? `Nivel ${progress.current_level_order ?? 1}`
    : 'Nivel 1';
  const progressPct = progress ? progress.progress_pct : 0;

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <StarBackdrop />

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSub}>{levelLabel}</Text>
            <Text style={styles.headerTitle}>Hola, {displayName}</Text>
          </View>
          <TouchableOpacity style={styles.settingsBtn} activeOpacity={0.8}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
              <Path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" stroke="#C0B5B3" strokeWidth={2} strokeLinecap="round" />
              <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" stroke="#C0B5B3" strokeWidth={2} strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
        </View>

        {/* Hero: guitar + action buttons */}
        <View style={styles.heroRow}>
          <View style={styles.guitarGlow}>
            <GuitarStar width={177} />
          </View>
          <View style={styles.actionCol}>
            <Text style={styles.actionColLabel}>Elige tu sección favorita</Text>
            <ActionButton
              bg="#2D4459" fg="#C0B5B3" label="Afina"
              onPress={() => nav.navigate('Tuner')}
              borderRadius={{
                borderTopLeftRadius: 20, borderTopRightRadius: 20,
                borderBottomLeftRadius: 20, borderBottomRightRadius: 5,
              }}
              icon={<TunerIcon color="#C0B5B3" size={16} />}
            />
            <ActionButton
              bg="#731425" fg="#F2F2F2" label="Canciones"
              onPress={() => (nav as any).getParent()?.navigate('ExploreTab')}
              borderRadius={{
                borderTopLeftRadius: 20, borderTopRightRadius: 5,
                borderBottomLeftRadius: 20, borderBottomRightRadius: 5,
              }}
              icon={<NotaMusicaIcon color="#F2F2F2" size={16} />}
            />
            <ActionButton
              bg="#F2B263" fg="#2C0001" label="Aprende"
              onPress={handleContinue}
              borderRadius={{
                borderTopLeftRadius: 20, borderTopRightRadius: 5,
                borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
              }}
              icon={<LogoGuitarraIcon color="#2C0001" size={16} />}
            />
          </View>
        </View>

        {/* Progress card */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Sigue por donde lo dejaste</Text>
          <View style={styles.progressCard}>
            {/* Nivel + estrella con % */}
            <View style={styles.progTopRow}>
              <Text style={styles.progLevelText}>{levelText}</Text>
              <View style={styles.progStarContainer}>
                <View style={styles.progStarRotate}>
                  <Svg width={75.48} height={50.54} viewBox="0 0 85.103165 55.791283">
                    <G transform="translate(-51.95728,-42.946257)">
                      <Path fill="#F2B263" d={PROGRE_PATH} />
                    </G>
                  </Svg>
                </View>
                <Text style={styles.progStarPct}>{progressPct}%</Text>
              </View>
            </View>
            {/* Barra de progreso */}
            <View style={styles.progBarTrack}>
              <View style={[styles.progBarFill, { width: `${progressPct}%` as any }]} />
            </View>
            {/* Botón + descripción */}
            <View style={styles.progBottom}>
              <ContinueButton onPress={handleContinue} />
              <Text style={styles.progDesc}>Aprende nuevos{'\n'}acordes con cejilla.</Text>
            </View>
          </View>
        </View>

        {/* Últimas canciones */}
        {songs.length > 0 && (
          <View style={[styles.section, { paddingRight: 0 }]}>
            <View style={styles.sectionRow}>
              <View>
                <Text style={styles.sectionTitle}>Tus canciones</Text>
                <Text style={styles.sectionSub}>Últimas analizadas</Text>
              </View>
              <TouchableOpacity onPress={() => nav.navigate('Library')}>
                <Text style={styles.seeAll}>Ver todas →</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.songScroll}>
              {songs.slice(0, 5).map((s: UserSong) => (
                <SongCard
                  key={s.id}
                  title={s.song.title ?? s.song.url ?? '—'}
                  artist={s.song.artist ?? '—'}
                  grad={['#F2B263', '#731425']}
                  coverUrl={resolveCoverUrl(s.song.cover_url, s.song.url)}
                  onPress={() => nav.navigate('AnalysisStatus', { analysisId: s.analysis_id, songUrl: s.song.url ?? '', songTitle: s.song.title ?? undefined, songArtist: s.song.artist ?? undefined })}
                />
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#100E11' },
  scroll: { paddingBottom: 20 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 22, paddingTop: 6,
  },
  headerSub:   { fontFamily: 'System', fontSize: 12, color: '#8C8884', letterSpacing: 0.3 },
  headerTitle: { fontFamily: 'Imprima', fontWeight: '700', fontSize: 28, color: '#F2E6C2', marginTop: 2, letterSpacing: 0.2 },
  settingsBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#1e1c1d',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.7,
    shadowRadius: 12,
    elevation: 10,
  },

  heroRow:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingTop: 4, gap: 16 },
  guitarGlow: {
    shadowColor: '#F2B263',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: 0,
  },
  actionCol: { gap: 16 },
  actionColLabel: { fontFamily: 'System', fontWeight: '700', fontSize: 20, color: '#F2F2F2', letterSpacing: -0.3, marginBottom: 6, width: 150 },

  actionBtn: {
    width: 150,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 14,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.22)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.45)',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.65,
    shadowRadius: 20,
    elevation: 18,
  },
  actionBtnLabel: { fontFamily: 'System', fontWeight: '700', fontSize: 15, letterSpacing: -0.2 },

  section:      { paddingHorizontal: 22, marginTop: 16 },
  sectionRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  sectionTitle: { fontFamily: 'Imprima', fontWeight: '700', fontSize: 20, color: '#F2E6C2', letterSpacing: 0.2 },
  sectionSub:   { fontFamily: 'System', fontSize: 11.5, color: '#8C8884', marginTop: 2 },
  seeAll:       { fontFamily: 'System', fontWeight: '500', fontSize: 12.5, color: '#F2B263' },

  progressCard: {
    backgroundColor: '#2e2e2e',
    borderRadius: 30, padding: 20,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.10)',
    borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.07)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.85,
    shadowRadius: 30,
    elevation: 24,
  },
  progTopRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  progLevelText: { fontFamily: 'Imprima', fontWeight: '700', fontSize: 22, color: '#F2E6C2' },
  progStarContainer: { width: 75.48, height: 50.54, justifyContent: 'center', alignItems: 'center' },
  progStarRotate:    { position: 'absolute', transform: [{ rotate: '-11.63deg' }] },
  progStarPct: {
    position: 'absolute', fontFamily: 'System', fontWeight: '700', fontSize: 22, color: '#2C0001',
  },
  progBarTrack: {
    height: 10, backgroundColor: '#1e1e1e', borderRadius: 999, overflow: 'hidden', marginBottom: 18,
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.5)',
  },
  progBarFill: { height: '100%' as any, backgroundColor: '#F2B263', borderRadius: 999 },
  progBottom: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  progDesc: { flex: 1, fontFamily: 'System', fontSize: 13, color: '#C0B5B3', lineHeight: 19 },

  continueBtnWrap: { width: BTN_W + 4, height: 48, position: 'relative' },
  continueBtnShadow: {
    position: 'absolute', top: 4, left: 4,
    width: BTN_W, height: 44, borderRadius: 14, backgroundColor: '#3d0810',
    shadowColor: '#731425',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.7,
    shadowRadius: 12,
    elevation: 8,
  },
  continueBtn: {
    position: 'absolute', top: 0, left: 0,
    width: BTN_W, height: 44, borderRadius: 14,
    backgroundColor: '#731425', justifyContent: 'center', paddingLeft: 20, overflow: 'hidden',
  },
  continueBtnText: { fontFamily: 'System', fontWeight: '700', fontSize: 15, color: '#F2E6C2' },
  continueBtnArrow: { position: 'absolute', right: 14, top: 13 },

  songScroll: { paddingLeft: 22, paddingRight: 22, gap: 12 },
  songCard:   { width: 132, flexShrink: 0 },
  songCover:  {
    width: 132, height: 132, borderRadius: 14,
    overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'flex-end',
    elevation: 18,
  },
  songPlayBtn: {
    width: 28, height: 28, borderRadius: 14, margin: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center', alignItems: 'center',
  },
  songTitle:  { fontFamily: 'System', fontWeight: '600', fontSize: 13, color: '#F2E6C2', marginTop: 9, letterSpacing: -0.3 },
  songArtist: { fontFamily: 'System', fontSize: 11.5, color: '#8C8884', marginTop: 2 },
});
