import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Filter, Users, AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { GroupCard } from "../components/GroupCard";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { Textarea } from "../components/ui/textarea";
import { Switch } from "../components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { useDebounce } from "../hooks/useDebounce";
import { apiRequest } from "../lib/api";
import { useI18n } from "../providers/I18nProvider";

export function BrowseGroupsPage() {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const { t, translateStatus, translateFrequency } = useI18n();

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const debouncedSearch = useDebounce(searchQuery, 200);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterFrequency, setFilterFrequency] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [joiningGroupId, setJoiningGroupId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [groups, setGroups] = useState([]);
  const [newGroup, setNewGroup] = useState({
    name: "",
    description: "",
    contributionAmount: "",
    maxMembers: "",
    frequency: "monthly",
    isPublic: true,
    winnerSelectionMode: "random",
  });

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) {
      setSearchQuery(q);
    }
  }, [searchParams]);

  const loadGroups = useCallback(async ({ skipCache = false, signal } = {}) => {
    setError("");
    try {
      const response = await apiRequest("/api/groups?limit=100", { skipCache, signal });
      setGroups(response.groups || []);
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(err.message || "Unable to load Equb groups.");
        setGroups([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadGroups({ signal: controller.signal });
    return () => controller.abort();
  }, [loadGroups]);

  const filteredGroups = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return groups.filter((group) => {
      const displayStatus = group.display_status || group.status;
      const matchesSearch =
        !term ||
        group.name?.toLowerCase().includes(term) ||
        group.description?.toLowerCase().includes(term) ||
        group.admin_name?.toLowerCase().includes(term);
      const matchesStatus = filterStatus === "all" || displayStatus === filterStatus;
      const matchesFreq = filterFrequency === "all" || group.frequency === filterFrequency;
      const matchesScope = scopeFilter === "all" || Boolean(group.is_member);
      return matchesSearch && matchesStatus && matchesFreq && matchesScope;
    });
  }, [groups, debouncedSearch, filterStatus, filterFrequency, scopeFilter]);

  async function handleJoin(groupId) {
    setJoiningGroupId(groupId);
    try {
      const response = await apiRequest(`/api/groups/${groupId}/join`, { method: "POST" });
      const updatedGroup = response.group;
      setGroups((current) =>
        current.map((g) =>
          g.id === groupId
            ? {
                ...g,
                ...updatedGroup,
                is_member: true,
                member_count: updatedGroup?.member_count ?? Number(g.member_count || 0) + 1,
                display_status:
                  updatedGroup?.display_status ?? updatedGroup?.status ?? g.display_status,
              }
            : g
        )
      );
      toast.success("Successfully joined the Equb group");
    } catch (err) {
      toast.error(err.message || "Could not join group");
    } finally {
      setJoiningGroupId(null);
    }
  }

  async function handleCreateGroup(e) {
    e.preventDefault();
    const contributionAmount = Number(newGroup.contributionAmount);
    const maxMembers = Number(newGroup.maxMembers);
    if (!newGroup.name.trim()) {
      toast.error("Please enter a group name.");
      return;
    }
    if (!Number.isFinite(contributionAmount) || contributionAmount <= 0) {
      toast.error("Contribution amount must be greater than 0.");
      return;
    }
    if (!Number.isInteger(maxMembers) || maxMembers < 2) {
      toast.error("Maximum members must be at least 2.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await apiRequest("/api/groups", {
        method: "POST",
        body: {
          name: newGroup.name.trim(),
          description: newGroup.description.trim() || null,
          contribution_amount: contributionAmount,
          max_members: maxMembers,
          frequency: newGroup.frequency,
          is_public: newGroup.isPublic,
          winner_selection_mode: newGroup.winnerSelectionMode,
          auto_select_winner: newGroup.winnerSelectionMode === "random",
          start_date: new Date().toISOString().split("T")[0],
        },
      });

      const created = response.group;
      setGroups((current) => [
        {
          ...created,
          is_member: true,
          member_count: 1,
          progress_percentage: 0,
          display_status: created.status || "open",
        },
        ...current,
      ]);
      setNewGroup({
        name: "",
        description: "",
        contributionAmount: "",
        maxMembers: "",
        frequency: "monthly",
        isPublic: true,
        winnerSelectionMode: "random",
      });
      setIsCreateModalOpen(false);
      toast.success("Equb group created");
    } catch (err) {
      toast.error(err.message || "Failed to create Equb group");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t("groups.title")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t("groups.subtitle")}</p>
        </div>

        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto h-11 sm:h-10 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white">
              <Plus className="w-4 h-4 mr-1.5" />
              {t("groups.createBtn")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("groups.modalTitle")}</DialogTitle>
              <DialogDescription>{t("groups.modalDesc")}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateGroup} className="space-y-3 py-1">
              <div className="space-y-1.5">
                <Label htmlFor="groupName">{t("groups.groupName")}</Label>
                <Input
                  id="groupName"
                  placeholder="e.g. Bole Tech Monthly Equb"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="groupDesc">{t("groups.descOptional")}</Label>
                <Textarea
                  id="groupDesc"
                  rows={2}
                  placeholder="Purpose or circle rules..."
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="contribution">{t("groups.contributionBirr")}</Label>
                  <Input
                    id="contribution"
                    type="number"
                    min="1"
                    placeholder="500"
                    value={newGroup.contributionAmount}
                    onChange={(e) => setNewGroup({ ...newGroup, contributionAmount: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="maxMembers">{t("groups.maxMembers")}</Label>
                  <Input
                    id="maxMembers"
                    type="number"
                    min="2"
                    placeholder="10"
                    value={newGroup.maxMembers}
                    onChange={(e) => setNewGroup({ ...newGroup, maxMembers: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="frequency">{t("groups.contributionCycle")}</Label>
                  <Select
                    value={newGroup.frequency}
                    onValueChange={(value) => setNewGroup({ ...newGroup, frequency: value })}
                  >
                    <SelectTrigger id="frequency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">{translateFrequency("daily")}</SelectItem>
                      <SelectItem value="weekly">{translateFrequency("weekly")}</SelectItem>
                      <SelectItem value="monthly">{translateFrequency("monthly")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="winnerMode">{t("groups.winnerSelection")}</Label>
                  <Select
                    value={newGroup.winnerSelectionMode}
                    onValueChange={(value) => setNewGroup({ ...newGroup, winnerSelectionMode: value })}
                  >
                    <SelectTrigger id="winnerMode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="random">{t("groups.randomDraw")}</SelectItem>
                      <SelectItem value="manual">{t("groups.manualSelection")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{t("groups.publiclyListed")}</p>
                  <p className="text-xs text-slate-500">{t("groups.publiclyListedHint")}</p>
                </div>
                <Switch
                  checked={newGroup.isPublic}
                  onCheckedChange={(checked) => setNewGroup({ ...newGroup, isPublic: checked })}
                />
              </div>

              <DialogFooter className="pt-2 flex-col-reverse sm:flex-row gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  {t("common.cancel")}
                </Button>
                <Button type="submit" className="bg-[#1E3A8A] hover:bg-[#1E3A8A]/90" disabled={isSaving}>
                  {isSaving ? t("groups.creating") : t("groups.createSubmit")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="flex rounded-lg bg-slate-100 p-1 shrink-0">
          {[
            { id: "all", label: t("groups.allCircles") },
            { id: "my", label: t("groups.myEqubs") },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScopeFilter(tab.id)}
              className={`px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium transition-colors flex-1 sm:flex-none ${
                scopeFilter === tab.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 relative min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            type="search"
            placeholder={t("groups.searchGroups")}
            className="pl-9 h-10 sm:h-9 bg-slate-50 border-slate-200"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2 shrink-0">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full sm:w-40 h-10 sm:h-9">
              <Filter className="w-3.5 h-3.5 mr-1.5 text-slate-400 shrink-0" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.allStatuses")}</SelectItem>
              <SelectItem value="open">{translateStatus("open")}</SelectItem>
              <SelectItem value="active">{translateStatus("active")}</SelectItem>
              <SelectItem value="full">{translateStatus("full")}</SelectItem>
              <SelectItem value="completed">{translateStatus("completed")}</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterFrequency} onValueChange={setFilterFrequency}>
            <SelectTrigger className="w-full sm:w-36 h-10 sm:h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.anyFrequency")}</SelectItem>
              <SelectItem value="daily">{translateFrequency("daily")}</SelectItem>
              <SelectItem value="weekly">{translateFrequency("weekly")}</SelectItem>
              <SelectItem value="monthly">{translateFrequency("monthly")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true);
              loadGroups({ skipCache: true });
            }}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            {t("common.retry")}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-5">
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 py-14 text-center px-4">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-medium text-slate-800">{t("groups.noMatch")}</p>
          <p className="text-sm text-slate-500 mt-1">{t("groups.clearFiltersHint")}</p>
          {(searchQuery || filterStatus !== "all" || filterFrequency !== "all" || scopeFilter !== "all") && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearchQuery("");
                setFilterStatus("all");
                setFilterFrequency("all");
                setScopeFilter("all");
              }}
            >
              {t("groups.resetFilters")}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 border border-slate-200 rounded-xl bg-white overflow-hidden">
          {filteredGroups.map((group, idx) => (
            <div
              key={group.id}
              className={`border-slate-200 ${idx % 2 === 0 ? "md:border-r" : ""} border-b last:border-b-0`}
            >
              <GroupCard
                id={group.id}
                name={group.name}
                members={group.member_count}
                maxMembers={group.max_members}
                contributionAmount={Number(group.contribution_amount)}
                progress={group.progress_percentage}
                admin={group.admin_name || group.creator_name}
                display_status={group.display_status}
                frequency={group.frequency}
                isMember={Boolean(group.is_member)}
                isPublic={Boolean(group.is_public)}
                joining={joiningGroupId === group.id}
                onJoin={() => handleJoin(group.id)}
                flat
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
