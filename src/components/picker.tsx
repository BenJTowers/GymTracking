"use client";
import { useState, type ReactNode } from "react";
import { Check, Plus, Search } from "lucide-react";
import { Form, Sheet, Submit } from "./controls";
import type { Option } from "@/lib/session";
import type { Mutation } from "@/lib/data";

export function Picker({
  title = "Add exercise",
  action,
  fields,
  exercises,
  trigger,
  selected,
  name = "item",
}: {
  title?: string;
  action: Mutation;
  fields?: Record<string, string>;
  exercises: Option[];
  trigger?: ReactNode;
  selected?: string;
  name?: string;
}) {
  const [search, setSearch] = useState("");
  const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const list = exercises.filter((e) => normalize(e.name).includes(normalize(search)));
  return (
    <Sheet
      title={title}
      onOpen={() => setSearch("")}
      trigger={
        trigger ?? (
          <>
            <Plus />
            Add exercise
          </>
        )
      }
      className={trigger ? "link small" : "btn dashed full"}
    >
      <div className="input-wrap mb-3">
        <Search />
        <input
          aria-label="Search exercises"
          placeholder="Search exercises"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <Form action={action} fields={fields}>
        <div className="options">
          {list.map((e) => (
            <Submit key={e.id} className="option" name={name} value={e.id}>
              {e.name}
              {selected === e.id ? <Check className="accent" /> : !selected ? <Plus /> : null}
            </Submit>
          ))}
          {!list.length && (
            <p className="muted py-4">
              {search ? "No matching exercises." : "All exercises are already included."}
            </p>
          )}
        </div>
      </Form>
    </Sheet>
  );
}
