import { EyeIcon, EyeSlashIcon, MegaphoneIcon, PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { AnnouncementDialog } from "@/components/admin/announcement-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { deleteAnnouncementAction, setAnnouncementPublishedAction } from "@/server/actions/admin";
import { getAnnouncements } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  const announcements = await getAnnouncements();
  const newButton = (
    <AnnouncementDialog
      trigger={
        <Button className="h-10">
          <PlusIcon /> New announcement
        </Button>
      }
    />
  );

  return (
    <div>
      <PageHeader title="Announcements" description="Notices shown on landlords' dashboards." actions={newButton} />
      {!announcements.length ? (
        <EmptyState icon={MegaphoneIcon} title="No announcements yet" description="Share platform news, guidelines, or maintenance notices with landlords." action={newButton} />
      ) : (
        <ul className="space-y-3">
          {announcements.map((a) => (
            <li key={a.id} className="rounded-lg border bg-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{a.title}</h2>
                    {a.is_published ? <Badge variant="success">Published</Badge> : <Badge variant="secondary">Draft</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {a.published_at ? `Published ${formatDate(a.published_at)}` : `Created ${formatDate(a.created_at)}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <ConfirmDialog
                    trigger={
                      <Button variant="ghost" size="sm">
                        {a.is_published ? <EyeSlashIcon /> : <EyeIcon />} {a.is_published ? "Unpublish" : "Publish"}
                      </Button>
                    }
                    title={a.is_published ? "Unpublish this announcement?" : "Publish this announcement?"}
                    description={a.is_published ? "Landlords will no longer see it." : "It will appear on every landlord's dashboard."}
                    confirmLabel={a.is_published ? "Unpublish" : "Publish"}
                    action={setAnnouncementPublishedAction.bind(null, a.id, !a.is_published)}
                    successMessage={a.is_published ? "Announcement unpublished." : "Announcement published."}
                  />
                  <AnnouncementDialog
                    announcement={{ id: a.id, values: { title: a.title, body: a.body, isPublished: a.is_published } }}
                    trigger={
                      <Button variant="ghost" size="sm" aria-label={`Edit ${a.title}`}>
                        <PencilSimpleIcon /> Edit
                      </Button>
                    }
                  />
                  <ConfirmDialog
                    trigger={
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label={`Delete ${a.title}`}>
                        <TrashIcon />
                      </Button>
                    }
                    title="Delete this announcement?"
                    description="This cannot be undone."
                    confirmLabel="Delete"
                    destructive
                    action={deleteAnnouncementAction.bind(null, a.id)}
                    successMessage="Announcement deleted."
                  />
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-foreground/90">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
