import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(
  () =>
    new Response(JSON.stringify({ error: "WS studio INSIGHT has been closed." }), {
      status: 410,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    }),
);
