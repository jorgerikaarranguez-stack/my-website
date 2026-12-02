import { PencilSimpleIcon, PlusIcon, TrashIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { MoveOutDialog } from "@/components/dashboard/move-out-dialog";
import { OccupantDialog } from "@/components/dashboard/occupant-dialog";
import { ViewTabs } from "@/components/dashboard/view-tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { deleteOccupantAction } from "@/server/actions/records";
import { getMyOccupants, getMyRoomOptions } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Occupants" };

export default async function OccupantsPage({ searchParams }: PageProps<"/dashboard/occupants">) {
  const { show } = await searchParams;
  const showPast = show === "all";
  const [occupants, roomOptions] = await Promise.all([getMyOccupants({ showPast }), getMyRoomOptions()]);

  const addButton = (
    <OccupantDialog
      roomOptions={roomOptions}
      trigger={
        <Button className="h-10" disabled={!roomOptions.length}>
          <PlusIcon /> Add occupant
        </Button>
      }
    />
  );

  return (
    <div>
      <PageHeader
        title="Occupants"
        description="Who lives in your rooms. Room availability updates automatically when people move in or out."
        actions={addButton}
      />
      <ViewTabs
        label="Occupant views"
        tabs={[
          { label: "Current", href: "/dashboard/occupants", active: !showPast },
          { label: "Current and past", href: "/dashboard/occupants?show=all", active: showPast },
        ]}
      />

      {!roomOptions.length ? (
        <EmptyState
          icon={UsersIcon}
          title="Add a room first"
          description="Occupants are recorded per room. Create a property and its rooms, then come back here."
          action={
            <Button asChild variant="outline">
              <Link href="/dashboard/properties">Go to my properties</Link>
            </Button>
          }
        />
      ) : !occupants.length ? (
        <EmptyState icon={UsersIcon} title="No occupants recorded" description="Add the people living in your rooms to track availability and payments." action={addButton} />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Room</TableHead>
                <TableHead className="hidden md:table-cell">Moved in</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {occupants.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="whitespace-normal">
                    <p className="font-medium">{o.full_name}</p>
                    {o.contact_phone && <p className="text-xs text-muted-foreground">{o.contact_phone}</p>}
                    <p className="text-xs text-muted-foreground sm:hidden">
                      {o.propertyName} · {o.roomName}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <p>{o.roomName}</p>
                    <p className="text-xs text-muted-foreground">{o.propertyName}</p>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap md:table-cell">{formatDate(o.move_in_date)}</TableCell>
                  <TableCell>
                    {o.move_out_date ? (
                      <Badge variant="secondary">Moved out {formatDate(o.move_out_date)}</Badge>
                    ) : (
                      <Badge variant="success">Living here</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {!o.move_out_date && <MoveOutDialog occupantId={o.id} name={o.full_name} moveInDate={o.move_in_date} />}
                      <OccupantDialog
                        roomOptions={roomOptions}
                        occupant={{
                          id: o.id,
                          values: {
                            roomId: o.room_id,
                            fullName: o.full_name,
                            contactPhone: o.contact_phone ?? "",
                            moveInDate: o.move_in_date,
                            moveOutDate: o.move_out_date ?? "",
                            notes: o.notes ?? "",
                          },
                        }}
                        trigger={
                          <Button variant="ghost" size="sm" aria-label={`Edit ${o.full_name}`}>
                            <PencilSimpleIcon /> <span className="hidden md:inline">Edit</span>
                          </Button>
                        }
                      />
                      <ConfirmDialog
                        trigger={
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label={`Delete ${o.full_name}`}>
                            <TrashIcon />
                          </Button>
                        }
                        title={`Delete ${o.full_name}?`}
                        description="Only use this for records entered by mistake. Occupants with payment records can't be deleted — record a move-out instead."
                        confirmLabel="Delete"
                        destructive
                        action={deleteOccupantAction.bind(null, o.id)}
                        successMessage="Occupant deleted."
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
