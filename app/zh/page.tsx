import OfficialHome from "../OfficialHome";
import { officialMetadata } from "../official-language";
export const metadata = officialMetadata("zh");
export default function Home() { return <OfficialHome locale="zh" />; }
