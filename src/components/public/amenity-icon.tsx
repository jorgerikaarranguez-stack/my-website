import {
  BedIcon,
  CarIcon,
  CheckIcon,
  CookingPotIcon,
  DeskIcon,
  DropHalfIcon,
  DropIcon,
  FanIcon,
  LightningIcon,
  LockersIcon,
  LockKeyIcon,
  MotorcycleIcon,
  SecurityCameraIcon,
  ShowerIcon,
  SnowflakeIcon,
  ToiletIcon,
  WashingMachineIcon,
  WifiHighIcon,
} from "@phosphor-icons/react/ssr";

/** Maps the icon name stored in `amenities.icon` to a Phosphor icon. */
const ICONS = {
  Bed: BedIcon,
  Car: CarIcon,
  CookingPot: CookingPotIcon,
  Desk: DeskIcon,
  Drop: DropIcon,
  DropHalf: DropHalfIcon,
  Fan: FanIcon,
  Lightning: LightningIcon,
  LockKey: LockKeyIcon,
  Lockers: LockersIcon,
  Motorcycle: MotorcycleIcon,
  SecurityCamera: SecurityCameraIcon,
  Shower: ShowerIcon,
  Snowflake: SnowflakeIcon,
  Toilet: ToiletIcon,
  WashingMachine: WashingMachineIcon,
  WifiHigh: WifiHighIcon,
} as const;

export function AmenityIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name as keyof typeof ICONS] ?? CheckIcon;
  return <Icon className={className} aria-hidden />;
}
