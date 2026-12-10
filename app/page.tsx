import OfficialHome from "./OfficialHome";
import { officialMetadata } from "./official-language";
export const metadata = officialMetadata("ja");
export default function Home() { return <OfficialHome locale="ja" />; }
