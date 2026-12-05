import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import GroupManagement from "./GroupManagement";
import { useI18n } from "../../providers/I18nProvider";

function AdminGroupsTab() {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("admin.groupsTabTitle")}</CardTitle>
        <CardDescription>{t("admin.groupsTabDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <GroupManagement />
      </CardContent>
    </Card>
  );
}

export default AdminGroupsTab;
