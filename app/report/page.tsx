"use client";

import { useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { categories, priorities, sdgMapping } from "@/lib/constants";
import { useUser } from "@/lib/useUser";
import AuthPanel from "@/components/AuthPanel";
import { supabase } from "@/lib/supabaseClient";

const MapPicker = dynamic(() => import("@/components/MapPicker"), {
  ssr: false,
});

const defaultLocation = { lat: 40.7128, lng: -74.006 };

export default function ReportPage() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<typeof categories[number]>(
    categories[0]
  );
  const [priority, setPriority] = useState<typeof priorities[number]>(
    priorities[0]
  );
  const [address, setAddress] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [position, setPosition] = useState(defaultLocation);
  const [submitting, setSubmitting] = useState(false);

  const sdgSuggestion = useMemo(() => sdgMapping[category], [category]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success("Location updated.");
      },
      () => toast.error("Unable to fetch your location.")
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      toast.error("Please sign in to submit an issue.");
      return;
    }
    if (!description.trim()) {
      toast.error("Please add a description.");
      return;
    }
    setSubmitting(true);

    try {
      // Ensure profile exists for older auth users created before profile trigger/backfill.
      const { error: profileError } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          name: (user.user_metadata?.name as string | undefined) ?? null,
        },
        { onConflict: "id", ignoreDuplicates: true }
      );
      if (profileError) throw profileError;

      const issueId = crypto.randomUUID();
      let imageUrl: string | null = null;

      if (image) {
        const fileExt = image.name.split(".").pop();
        const filePath = `${user.id}/${issueId}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("issue-images")
          .upload(filePath, image, {
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage
          .from("issue-images")
          .getPublicUrl(filePath);
        imageUrl = data.publicUrl;
      }

      const { error: insertError } = await supabase
        .from("issues")
        .insert({
          id: issueId,
          reporter_id: user.id,
          title: title.trim() || null,
          description: description.trim(),
          category,
          priority,
          status: "Submitted",
          department: null,
          lat: position.lat,
          lng: position.lng,
          address_text: address.trim() || null,
          image_url: imageUrl,
          sdg_goal: sdgSuggestion.goal,
          sdg_target: sdgSuggestion.target,
        })
        .select("id")
        .single();

      if (insertError) throw insertError;

      toast.success("Issue submitted successfully!");
      setTitle("");
      setDescription("");
      setAddress("");
      setImage(null);
      setCategory(categories[0]);
      setPriority(priorities[0]);
      setPosition(defaultLocation);
      router.push("/my");
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error &&
              typeof (error as { message: unknown }).message === "string"
            ? (error as { message: string }).message
            : "Submission failed.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              Citizen Report
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-100">
              Report a city issue
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Capture the issue, add a photo, and pinpoint the exact location.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="glass space-y-4 rounded-3xl p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs uppercase text-slate-400">Category</label>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as typeof categories[number])
                  }
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs uppercase text-slate-400">Priority</label>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value as typeof priorities[number])
                  }
                >
                  {priorities.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs uppercase text-slate-400">Title (optional)</label>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Broken streetlight at Elm Street"
              />
            </div>
            <div>
              <label className="text-xs uppercase text-slate-400">Description</label>
              <textarea
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                placeholder="Describe the issue, safety concerns, and any helpful details."
                required
              />
            </div>
            <div>
              <label className="text-xs uppercase text-slate-400">Address (optional)</label>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Near 123 Main St"
              />
            </div>
            <div>
              <label className="text-xs uppercase text-slate-400">Photo</label>
              <input
                type="file"
                accept="image/*"
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                onChange={(event) => setImage(event.target.files?.[0] ?? null)}
              />
            </div>
            <div>
              <label className="text-xs uppercase text-slate-400">Location</label>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span>
                  Lat: {position.lat.toFixed(5)}, Lng: {position.lng.toFixed(5)}
                </span>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-200"
                >
                  Use my location
                </button>
              </div>
              <div className="mt-3 overflow-hidden rounded-2xl border border-white/10">
                <MapPicker
                  value={position}
                  onChange={(lat, lng) => setPosition({ lat, lng })}
                  height={320}
                />
              </div>
            </div>
            <div className="rounded-2xl border border-dashed border-cyan-400/40 bg-cyan-400/10 p-4 text-xs text-cyan-200">
              SDG suggestion: Goal {sdgSuggestion.goal} - Target {sdgSuggestion.target}
            </div>
            <button
              type="submit"
              disabled={submitting || loading || !user}
              className="w-full rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950"
            >
              {user ? "Submit issue" : "Sign in to submit"}
            </button>
          </form>
        </div>

        <div className="space-y-4">
          <AuthPanel
            title="Citizen access"
            description="Sign in to submit and track your reports."
          />
          <div className="glass rounded-3xl p-6 text-sm text-slate-300">
            <p className="text-slate-200">Tips for faster resolution</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              <li>Be specific about the exact location.</li>
              <li>Include a photo with clear visibility.</li>
              <li>Pick the highest urgency only if safety is at risk.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
