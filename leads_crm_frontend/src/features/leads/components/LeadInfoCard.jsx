import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/utils/formatDate";
import StatusBadge from "./StatusBadge";

function Row({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-sm sm:text-right">{children}</dd>
    </div>
  );
}

const empty = <span className="text-muted-foreground">-</span>;

export default function LeadInfoCard({ lead }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="divide-y">
          <Row label="Status">
            <StatusBadge status={lead.status} />
          </Row>
          <Row label="Email">
            {lead.email ? (
              <a href={`mailto:${lead.email}`} className="hover:underline">
                {lead.email}
              </a>
            ) : (
              empty
            )}
          </Row>
          <Row label="Phone">
            {lead.phone ? (
              <a href={`tel:${lead.phone}`} className="hover:underline">
                {lead.phone}
              </a>
            ) : (
              empty
            )}
          </Row>
          <Row label="Company">{lead.company || empty}</Row>
          <Row label="Source">{lead.source || empty}</Row>
          <Row label="Assigned to">
            {lead.assignedTo?.name || (
              <span className="text-muted-foreground">Unassigned</span>
            )}
          </Row>
          <Row label="Created by">{lead.createdBy?.name || empty}</Row>
          <Row label="Created">{formatDate(lead.createdAt)}</Row>
          <Row label="Last updated">{formatDate(lead.updatedAt)}</Row>
        </dl>
      </CardContent>
    </Card>
  );
}
