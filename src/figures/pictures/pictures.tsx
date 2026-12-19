import type { ReactNode } from "react";

import type { PictureDrawing } from "~/gosho-db/content";

import { AntHoledRidge } from "./AntHoledRidge";
import { AutumnWillow } from "./AutumnWillow";
import { SpreadingBanyan, TinySeed } from "./BanyanAndSeed";
import { BirdOnBranch } from "./BirdOnBranch";
import { BirdWithTwoWings } from "./BirdWithTwoWings";
import { BoatOnSea } from "./BoatOnSea";
import { BodyAndShadow } from "./BodyAndShadow";
import { Bow } from "./Bow";
import { BowmanAndSun } from "./BowmanAndSun";
import { BrokenBowl } from "./BrokenBowl";
import { BronzeMirror } from "./BronzeMirror";
import { CagedBird } from "./CagedBird";
import { CowAndCalf } from "./CowAndCalf";
import { CrossMarkedCake } from "./CrossMarkedCake";
import { CrystalBall } from "./CrystalBall";
import { DragonGate } from "./DragonGate";
import { DyedCloth } from "./DyedCloth";
import { Fire } from "./Fire";
import { FireMaking } from "./FireMaking";
import { Firefly } from "./Firefly";
import { FlowingWater } from "./FlowingWater";
import { FourBlossoms } from "./FourBlossoms";
import { FullMoon } from "./FullMoon";
import { GreatEarth } from "./GreatEarth";
import { HenAndChickAtShell } from "./HenAndChickAtShell";
import { HenOnEggs } from "./HenOnEggs";
import { HoofprintPuddle } from "./HoofprintPuddle";
import { JewelInRobe } from "./JewelInRobe";
import { LacquerBowl } from "./LacquerBowl";
import { LeakingShip } from "./LeakingShip";
import { BarkingFox, RoaringLion } from "./LionAndFox";
import { LyingLion } from "./LyingLion";
import { MadElephant } from "./MadElephant";
import { MoonAndThreeStars } from "./MoonAndThreeStars";
import { MoonInPond } from "./MoonInPond";
import { MoonlessMuddyPond } from "./MoonlessMuddyPond";
import { MuddyLotusPond } from "./MuddyLotusPond";
import { OilLamp } from "./OilLamp";
import { OpenSea } from "./OpenSea";
import { ParentAndSickChild } from "./ParentAndSickChild";
import { PickleTubAndTide } from "./PickleTubAndTide";
import { PineAndVine } from "./PineAndVine";
import { PlumBough } from "./PlumBough";
import { CountingNeighboursWealth, EmptyPurse } from "./PoorMan";
import { RisingSun } from "./RisingSun";
import { RobeOnPlumTree } from "./RobeOnPlumTree";
import { Field, Seeds, Sower } from "./SeedSowing";
import { SnowPile } from "./SnowPile";
import { SoilOnFingernail } from "./SoilOnFingernail";
import { StepOnThinIce } from "./StepOnThinIce";
import { SutraStore } from "./SutraStore";
import { SwordOnGrave } from "./SwordOnGrave";
import { TreeOnItsRoots } from "./TreeOnItsRoots";
import { TurtleAndDriftwood } from "./TurtleAndDriftwood";
import { TwoWheeledCart } from "./TwoWheeledCart";
import { WhiteHorse } from "./WhiteHorse";
import { WhiteOxCart } from "./WhiteOxCart";
import { WornGoldBag } from "./WornGoldBag";

export const PICTURES: Record<PictureDrawing, ReactNode> = {
  "clouded-mirror": <BronzeMirror face="clouded" />,
  "polished-mirror": <BronzeMirror face="polished" />,
  "carp-below-falls": <DragonGate climber="carp" />,
  "dragon-above-falls": <DragonGate climber="dragon" />,
  "turtle-and-driftwood": <TurtleAndDriftwood />,
  "leaking-ship": <LeakingShip />,
  "ant-holed-ridge": <AntHoledRidge />,
  fire: <Fire />,
  "flowing-water": <FlowingWater />,
  "bird-with-two-wings": <BirdWithTwoWings />,
  "two-wheeled-cart": <TwoWheeledCart />,
  "white-ox-cart": <WhiteOxCart />,
  "hen-on-eggs": <HenOnEggs />,
  "cow-and-calf": <CowAndCalf />,
  "oil-lamp": <OilLamp />,
  "winter-branch": <PlumBough season="winter" />,
  "spring-branch": <PlumBough season="spring" />,
  "rooted-tree": <TreeOnItsRoots roots="buried" />,
  "bare-root-tree": <TreeOnItsRoots roots="bare" />,
  "gold-in-worn-bag": <WornGoldBag />,
  "lotus-in-muddy-pond": <MuddyLotusPond />,
  "full-moon": <FullMoon />,
  "clouded-moon": <FullMoon clouded />,
  "moon-in-pond": <MoonInPond />,
  "rising-sun": <RisingSun />,
  firefly: <Firefly />,
  "cross-marked-cake": <CrossMarkedCake />,
  snow: <SnowPile />,
  "lacquer-bowl": <LacquerBowl />,
  "neighing-horse-and-bird": <WhiteHorse pose="neighing" />,
  "silent-horse": <WhiteHorse pose="silent" />,
  "roaring-lion": <RoaringLion />,
  "barking-fox": <BarkingFox />,
  "counting-neighbours-wealth": <CountingNeighboursWealth />,
  "empty-purse": <EmptyPurse />,
  "upright-body-and-shadow": <BodyAndShadow posture="upright" />,
  "bent-body-and-shadow": <BodyAndShadow posture="bent" />,
  seeds: <Seeds />,
  sower: <Sower />,
  field: <Field />,
  "drunk-man-with-jewel": <JewelInRobe moment="drunk" />,
  "wanderer-with-jewel": <JewelInRobe moment="wandering" />,
  "caged-bird-singing": <CagedBird />,
  "birds-around-cage": <CagedBird flockGathers />,
  "hen-and-chick-at-the-shell": <HenAndChickAtShell />,
  "autumn-willow": <AutumnWillow />,
  "broken-clay-bowl": <BrokenBowl of="clay" />,
  "broken-gold-bowl": <BrokenBowl of="gold" />,
  "crystal-in-sunlight": <CrystalBall facing="sun" />,
  "crystal-in-moonlight": <CrystalBall facing="moon" />,
  "fire-making-tools": <FireMaking tools="apart" />,
  "sparks-on-tinder": <FireMaking tools="together" />,
  "locked-store": <SutraStore doors="locked" />,
  "opened-store": <SutraStore doors="opened" />,
  "soil-on-fingernail": <SoilOnFingernail />,
  "great-earth": <GreatEarth />,
  "tiny-seed": <TinySeed />,
  "spreading-banyan": <SpreadingBanyan />,
  "vine-on-short-pine": <PineAndVine pine="short" />,
  "vine-on-tall-pine": <PineAndVine pine="tall" />,
  "withered-pine-and-vine": <PineAndVine pine="withered" />,
  "muddy-water-without-moon": <MoonlessMuddyPond />,
  "tub-at-high-tide": <PickleTubAndTide tide="high" />,
  "tub-at-low-tide": <PickleTubAndTide tide="low" />,
  "hoofprint-puddle": <HoofprintPuddle />,
  "open-sea": <OpenSea />,
  "sleeping-lion": <LyingLion mood="sleeping" />,
  "angered-lion": <LyingLion mood="angered" />,
  "mad-elephant": <MadElephant />,
  "great-bird-on-branch": <BirdOnBranch bird="great" />,
  "wren-on-broken-branch": <BirdOnBranch bird="wren" />,
  "taut-bow": <Bow tension="taut" />,
  "slack-bow": <Bow tension="slack" />,
  "pale-blue-cloth": <DyedCloth dye="pale" />,
  "deep-blue-cloth": <DyedCloth dye="deep" />,
  "small-boat": <BoatOnSea size="small" />,
  "great-ship": <BoatOnSea size="great" />,
  "robe-on-plum-tree": <RobeOnPlumTree />,
  "sword-on-grave": <SwordOnGrave />,
  "bowman-and-sun": <BowmanAndSun />,
  "moon-and-three-stars": <MoonAndThreeStars />,
  "step-on-thin-ice": <StepOnThinIce />,
  "four-blossoms": <FourBlossoms />,
  "mother-with-sick-child": <ParentAndSickChild parent="mother" />,
  "father-with-needle": <ParentAndSickChild parent="father" />,
};
