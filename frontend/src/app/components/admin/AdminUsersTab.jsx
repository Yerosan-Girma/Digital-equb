import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import UserManagement from "./UserManagement";
import { useI18n } from "../../providers/I18nProvider";

function AdminUsersTab() {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("admin.usersTabTitle")}</CardTitle>
        <CardDescription>{t("admin.usersTabDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <UserManagement />
      </CardContent>
    </Card>
  );
}

export default AdminUsersTab;
