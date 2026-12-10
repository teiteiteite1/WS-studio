import OfficialHome from "../OfficialHome";
import { officialMetadata } from "../official-language";
export const metadata = officialMetadata("en");
export default function Home() { return <OfficialHome locale="en" />; }
