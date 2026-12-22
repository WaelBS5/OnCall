export type Category = "Logs" | "Metrics" | "Traces" | "Deployments";
type Evidence = [
  id: string,
  category: Category,
  target: string,
  label: string,
  content: string,
];
type Option = [id: string, label: string, reason: string];
export type Level = "Junior" | "Mid-level" | "Senior" | "Staff";
export interface Incident {
  level: Level;
  discipline: string;
  key: string[];
  id: string;
  title: string;
  severity: number;
  company: string;
  time: string;
  brief: string;
  nodes: [string, "Healthy" | "Degraded" | "Busy"][];
  edges: [number, number][];
  metrics: [string, string][];
  queries: Evidence[];
  causes: Option[];
  fixes: Option[];
  cause: string;
  fix: string;
  explanation: string;
  follow: string;
}
const originals: Omit<Incident, "level" | "discipline" | "key">[] = [
  {
    id: "phantom",
    title: "The Phantom Timeout",
    severity: 1,
    company: "Atlas Commerce",
    time: "14:06",
    brief:
      "Checkout requests are timing out, but customers can still browse the store.",
    nodes: [
      ["Client", "Healthy"],
      ["Gateway", "Healthy"],
      ["Checkout", "Degraded"],
      ["PostgreSQL", "Healthy"],
      ["Redis", "Healthy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    metrics: [
      ["Checkout errors", "34%"],
      ["Latency p99", "8.4s"],
      ["Browsing", "Healthy"],
    ],
    queries: [
      [
        "routes",
        "Logs",
        "Gateway",
        "Inspect upstream responses",
        "14:06:02 POST /checkout 504 upstream timeout\n14:06:02 GET /products 200\nOther routes 2xx · retries unchanged",
      ],
      [
        "db",
        "Metrics",
        "PostgreSQL",
        "Check database headroom",
        "CPU 28%   connections 42% utilized\nQuery p95 17ms   lock waits flat",
      ],
      [
        "pay",
        "Logs",
        "Payments",
        "Check provider responses",
        "14:06–14:10  POST /charge  2xx\nNo throttling on requests reaching provider",
      ],
      [
        "span",
        "Traces",
        "Checkout",
        "Follow a slow checkout",
        "POST /checkout  5051ms\n├ pool.acquire  5000ms\n├ SQL.select      16ms\n└ order.build     35ms",
      ],
      [
        "cache",
        "Metrics",
        "Redis",
        "Inspect cache health",
        "Hit rate 96%   p95 2ms   evictions 0\nNo shift since 13:45",
      ],
      [
        "release",
        "Deployments",
        "Checkout",
        "Review release diff",
        "14:05  config rollout · only change\n- DB_POOL_MAX=60\n+ DB_POOL_MAX=10\n14:06  first timeout",
      ],
      [
        "errors",
        "Logs",
        "Checkout",
        "Sample replica errors",
        "14:06:03 PoolAcquireTimeout: no available DB connection after 5000ms\nRepeated on all replicas · no payment auth errors",
      ],
      [
        "pool",
        "Metrics",
        "Checkout",
        "Check resource contention",
        "Per replica · DB pool\nactive 10/10   pending 120   acquire p95 5s\nDemand unchanged since 13:45",
      ],
    ],
    causes: [
      [
        "redis",
        "Redis eviction storm",
        "Redis kept a 96% hit rate with no evictions.",
      ],
      ["pool", "A reduced pool limit exhausted checkout connections", ""],
      [
        "cpu",
        "PostgreSQL CPU saturation",
        "Database CPU was only 28% and queries stayed fast.",
      ],
      [
        "payment",
        "Payment provider outage",
        "Charges succeeded whenever checkout reached the provider.",
      ],
      [
        "tls",
        "Gateway TLS validation failure",
        "Calls reached checkout and waited for connections. TLS had already succeeded.",
      ],
    ],
    fixes: [
      [
        "retry",
        "Add gateway retries",
        "Retries put more demand on an already full pool.",
      ],
      [
        "flush",
        "Flush Redis",
        "Clearing a healthy cache increases database demand.",
      ],
      [
        "restore",
        "Restore the previous pool limit and monitor DB headroom",
        "",
      ],
      [
        "restart",
        "Restart all PostgreSQL instances",
        "Restarts disrupt healthy queries and leave the application limit in place.",
      ],
    ],
    cause: "pool",
    fix: "restore",
    explanation:
      "A configuration release cut each replica’s pool from 60 connections to 10. Checkout spent five seconds waiting for a slot even though SQL took only 16 ms. Restoring the safe limit relieves the queue while the database still has capacity.",
    follow:
      "Validate pool limits against a total connection budget and alert on acquisition delays.",
  },
  {
    id: "echo",
    title: "The Echo Chamber",
    severity: 2,
    company: "RelayDesk",
    time: "09:42",
    brief:
      "Webhook deliveries are running 22 minutes late despite steady incoming traffic.",
    nodes: [
      ["API", "Healthy"],
      ["Queue", "Busy"],
      ["Workers", "Busy"],
      ["Destination", "Degraded"],
      ["Ledger", "Healthy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    metrics: [
      ["Delivery lag", "22m"],
      ["Backlog", "Rising"],
      ["API success", "99.9%"],
    ],
    queries: [
      [
        "out",
        "Metrics",
        "Destination",
        "Inspect webhook latency",
        "09:38  p95 3200ms\n09:42  p95   85ms (baseline)\nOccasional 503s persist · most requests 2xx",
      ],
      [
        "in",
        "Logs",
        "API",
        "Sample incoming events",
        "09:37–09:42  ingress ~200/s (steady)\nDuplicate event IDs: 0",
      ],
      [
        "load",
        "Metrics",
        "Workers",
        "Check worker scaling",
        "CPU 97% · temporary scale-out\nAttempts/s +65% · retry share still high",
      ],
      [
        "retry",
        "Logs",
        "Workers",
        "Compare delivery attempts",
        "09:42:00.002 evt_45 retry scheduled delay=0ms attempt=1\n09:42:00.009 evt_45 retry scheduled delay=0ms attempt=1\n09:42:00.015 evt_45 retry scheduled delay=0ms attempt=1",
      ],
      [
        "ledger",
        "Metrics",
        "Ledger",
        "Check storage pressure",
        "Write p95 steady 4ms · errors 0 · capacity 31%\nRepeated writes clustered on same event IDs",
      ],
      [
        "config",
        "Deployments",
        "Workers",
        "Review worker rollout",
        "09:30 delivery policy\nretry.delay: exponential → 0ms\nrepublish.preserveAttempt: true → false",
      ],
      [
        "mix",
        "Metrics",
        "Queue",
        "Break down queued messages",
        "Retry 87%   Original 13%\nNew events steady · enqueue errors 0",
      ],
      [
        "span",
        "Traces",
        "Workers",
        "Trace a failed delivery",
        "+0ms  deliver evt_45 attempt=1 → 503\n+1ms  republish evt_45 attempt=null\n+2ms  consume evt_45 attempt=1",
      ],
    ],
    causes: [
      ["storm", "Immediate retries with reset attempt counters", ""],
      [
        "traffic",
        "Ingress traffic surge",
        "The API still ingested 200 unique events per second.",
      ],
      [
        "queue",
        "Queue storage failure",
        "Enqueues worked and traces showed immediate redelivery.",
      ],
      [
        "out",
        "Permanent destination outage",
        "Latency recovered and most webhooks succeeded.",
      ],
      [
        "ledger",
        "Attempt ledger bottleneck",
        "Ledger writes stayed fast with spare capacity.",
      ],
    ],
    fixes: [
      [
        "scale",
        "Double the worker count only",
        "Extra workers accelerated the same loop.",
      ],
      [
        "api",
        "Increase API retry rates",
        "Additional ingress attempts cannot break a delivery loop.",
      ],
      [
        "drop",
        "Discard all queued events",
        "This loses legitimate events and the next failure starts the loop again.",
      ],
      [
        "rollback",
        "Restore bounded backoff and counters, then rate-limit the drain",
        "",
      ],
    ],
    cause: "storm",
    fix: "rollback",
    explanation:
      "A short webhook slowdown triggered a faulty retry policy. Republished failures lost their attempt count and returned immediately, crowding out new work. Preserving counts and spacing retries caps the loop so workers can safely drain the backlog.",
    follow:
      "Set retry budgets, isolate exhausted messages in a dead-letter queue and make delivery duplicate-safe.",
  },
  {
    id: "expiry",
    title: "The Expiry Wave",
    severity: 1,
    company: "Beacon Travel",
    time: "11:00",
    brief:
      "Thousands of flight searches slow to a crawl at the top of every hour.",
    nodes: [
      ["Client", "Healthy"],
      ["Search API", "Degraded"],
      ["Cache", "Healthy"],
      ["Database", "Busy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
    metrics: [
      ["Search p99", "12s"],
      ["DB CPU", "96%"],
      ["Ingress", "Steady"],
    ],
    queries: [
      [
        "query",
        "Logs",
        "Database",
        "Compare query signatures",
        "10:00 & 11:00  connections OK\nSELECT availability · fingerprint 7ea\nSame query shape as healthy window",
      ],
      [
        "rate",
        "Metrics",
        "Search API",
        "Compare arrival rates",
        "09:55 501/s   10:00 499/s\n10:55 498/s   11:00 502/s",
      ],
      [
        "trace",
        "Traces",
        "Search API",
        "Compare two searches",
        "10:59:58 cache hit 12ms\n11:00:02 cache miss → SQL queue 11.8s → fetch 23ms",
      ],
      [
        "edge",
        "Logs",
        "Gateway",
        "Review edge traffic",
        "11:00  bot signatures normal · no auth loops\nTimeout and retry policy unchanged",
      ],
      [
        "keys",
        "Metrics",
        "Cache",
        "Inspect key churn",
        "10:00 & 11:00  misses 4% → 93%\n8,420 hot keys expired in 2s\nCPU and memory normal",
      ],
      [
        "change",
        "Deployments",
        "Cache",
        "Inspect refresh settings",
        "Last release · all hot keys\nrefresh at HH:00   TTL 3600s\njitter off   coalescing off",
      ],
      [
        "sql",
        "Metrics",
        "Database",
        "Inspect database load",
        "At :00 queries/s ×18 · CPU 96%\nCPU returns to 24% as cache refills",
      ],
      [
        "miss",
        "Logs",
        "Search API",
        "Sample concurrent requests",
        "11:00:01.001 req_a MISS LHR-CDG → SQL start\n11:00:01.001 req_b MISS LHR-CDG → SQL start\n11:00:01.002 req_c MISS LHR-CDG → SQL start",
      ],
    ],
    causes: [
      [
        "demand",
        "External demand spike",
        "Arrival rate held near 500 searches per second.",
      ],
      [
        "hardware",
        "Cache hardware failure",
        "The cache was healthy and reported scheduled expirations.",
      ],
      [
        "sql",
        "Newly inefficient SQL query",
        "The query fingerprint stayed the same. Volume increased.",
      ],
      ["stampede", "Synchronized expiry triggered a cache stampede", ""],
      [
        "gateway",
        "Gateway retry loop",
        "Ingress stayed flat and distinct requests independently missed the cache.",
      ],
    ],
    fixes: [
      [
        "stagger",
        "Undo synchronized TTLs, stagger refreshes and coalesce misses",
        "",
      ],
      [
        "flush",
        "Flush every cache key",
        "Another mass eviction immediately recreates the surge.",
      ],
      [
        "disable",
        "Disable caching permanently",
        "This sends every search to the overloaded database.",
      ],
      [
        "retry",
        "Increase gateway retries",
        "Retries duplicate work during the spike.",
      ],
    ],
    cause: "stampede",
    fix: "stagger",
    explanation:
      "Identical one-hour lifetimes expired thousands of hot keys together. Concurrent searches rebuilt the same entries independently, multiplying SQL traffic eighteenfold. Staggering expiry spreads the load and sharing one rebuild per key stops duplicate queries.",
    follow:
      "Add random TTL jitter, serve stale results while refreshing where safe, and alert on falling hit rates.",
  },
  {
    id: "drafts",
    title: "The Vanishing Drafts",
    severity: 2,
    company: "Quill Press",
    time: "18:17",
    brief:
      "Authors save a revision, refresh the page, and watch their last paragraph disappear.",
    nodes: [
      ["Editor", "Healthy"],
      ["Gateway", "Healthy"],
      ["Drafts API", "Degraded"],
      ["Primary", "Healthy"],
      ["Replica", "Busy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    metrics: [
      ["Stale reads", "38%"],
      ["Save p95", "84ms"],
      ["Save success", "100%"],
    ],
    queries: [
      [
        "browser",
        "Logs",
        "Editor",
        "Inspect a refresh",
        "18:17:12  PUT /draft/81 → 200 revision=39\n18:17:13  GET /draft/81 → 200 revision=38\n18:18:45  GET /draft/81 → 200 revision=39",
      ],
      [
        "write",
        "Metrics",
        "Primary",
        "Check commit health",
        "Commits 340/s · rollbacks 0/s\nDisk 48% full · fsync p95 3ms",
      ],
      [
        "edge",
        "Logs",
        "Gateway",
        "Inspect response headers",
        "GET /draft/81  Cache-Control: no-store\nedge_cache=BYPASS   upstream_rev=38",
      ],
      [
        "routes",
        "Deployments",
        "Drafts API",
        "Compare read routing",
        "18:00  writer affinity after save: 120s → 0s\nGET traffic: nearest reader\nPUT traffic: unchanged",
      ],
      [
        "session",
        "Traces",
        "Drafts API",
        "Follow one author",
        "session=8e  PUT commit primary@39\n+1.1s  GET reader-2@38\n+93s   GET reader-2@39",
      ],
      [
        "history",
        "Logs",
        "Primary",
        "Check edit history",
        "draft=81  18:17:12 COMMIT rev=39 author=8e\nNo deletes, competing edits or reverts",
      ],
      [
        "delay",
        "Metrics",
        "Replica",
        "Compare replay positions",
        "reader-1 lag 0.1s  reader-2 lag 91s\nreader-2 applying nightly import since 18:15",
      ],
      [
        "network",
        "Metrics",
        "Gateway",
        "Check transport errors",
        "Connection resets 0 · 5xx 0\nRequest loss 0% · p99 113ms",
      ],
    ],
    causes: [
      [
        "browser",
        "The editor failed to send changes",
        "The editor received a new committed revision.",
      ],
      [
        "conflict",
        "Another author overwrote the draft",
        "No competing edit or revert appears in the history.",
      ],
      ["lag", "Reads after writes reached a lagging replica", ""],
      [
        "cache",
        "The gateway cached an old response",
        "The upstream itself returned revision 38 on a cache bypass.",
      ],
      [
        "disk",
        "The primary ran out of disk space",
        "There was ample free disk space and no rollback.",
      ],
    ],
    fixes: [
      [
        "purge",
        "Purge gateway caches",
        "Draft reads bypass the gateway cache.",
      ],
      [
        "route",
        "Pin recent writers to the primary and drain the lagging reader",
        "",
      ],
      [
        "retry",
        "Resend every successful save",
        "The data already committed. Duplicate edits risk conflicts.",
      ],
      [
        "restore",
        "Restore the primary from yesterday’s backup",
        "This destroys valid work and does nothing to correct routing.",
      ],
    ],
    cause: "lag",
    fix: "route",
    explanation:
      "A routing change removed the two-minute grace period for authors to read their writes. During an import, one replica fell 91 seconds behind. Saves committed, but refreshes showed older revisions. Sending recent writers to the primary restores immediate visibility while the reader catches up.",
    follow:
      "Track replay positions and route each session only to readers that have applied its last write.",
  },
  {
    id: "canary",
    title: "Every Fourth Request",
    severity: 1,
    company: "Pavilion Tickets",
    time: "20:01",
    brief:
      "A quarter of seat reservations fail instantly. A second attempt often works.",
    nodes: [
      ["Fan", "Healthy"],
      ["Edge", "Healthy"],
      ["Router", "Degraded"],
      ["Stable", "Healthy"],
      ["Canary", "Degraded"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    metrics: [
      ["HTTP 502", "25%"],
      ["Failure p50", "3ms"],
      ["Browse", "Healthy"],
    ],
    queries: [
      [
        "split",
        "Metrics",
        "Router",
        "Group failures by upstream",
        "stable  750/s  0% failed\ncanary  250/s  100% failed",
      ],
      [
        "reservation",
        "Traces",
        "Edge",
        "Trace a failed reservation",
        "POST /hold 3ms\nedge → router → connect failed\nNo application or seat-lock span",
      ],
      [
        "canary",
        "Logs",
        "Canary",
        "Review process startup",
        "20:00:00  serving HTTP on :8081\n20:00:01  admin ready on :9000\n20:01:00  /ready 200 · business requests 0",
      ],
      [
        "load",
        "Metrics",
        "Stable",
        "Inspect stable capacity",
        "Capacity tested to 1500/s\nCurrent 750/s · CPU 41% · lock waits 0",
      ],
      [
        "probe",
        "Deployments",
        "Router",
        "Check routing manifest",
        "20:00 canary weight 0 → 25%\nBoth pools: traffic port 8080 · health port 9000",
      ],
      [
        "refusal",
        "Logs",
        "Router",
        "Sample upstream errors",
        "20:01:05 dial canary-2:8080 connection refused\n20:01:06 dial canary-1:8080 connection refused",
      ],
      [
        "status",
        "Metrics",
        "Canary",
        "Compare readiness and traffic",
        "Ready 4/4 · restarts 0\nCPU 2% · request count 0 (excluding probes)",
      ],
      [
        "stable",
        "Logs",
        "Stable",
        "Check seat allocation",
        "20:01:08 POST /hold seat=C12 201\nInventory current · no sold-out exceptions",
      ],
    ],
    causes: [
      [
        "inventory",
        "A section sold out",
        "A failed connection never reaches inventory.",
      ],
      [
        "lock",
        "Seat lock contention",
        "The errors precede seat allocation. Stable has no lock waits.",
      ],
      [
        "crash",
        "Canary processes keep restarting",
        "All four processes stayed ready without restarts.",
      ],
      [
        "capacity",
        "Stable capacity exhausted",
        "Stable served half its tested capacity without errors.",
      ],
      ["port", "The router targets the wrong canary port", ""],
    ],
    fixes: [
      [
        "probe",
        "Probe the admin port more often",
        "That port already returns healthy while the traffic port refuses connections.",
      ],
      [
        "add",
        "Scale the canary pool",
        "New replicas would inherit the same mismatch.",
      ],
      ["drain", "Route all traffic to stable, then align the canary ports", ""],
      [
        "wait",
        "Extend seat lock timeouts",
        "No lock is acquired on the failing path.",
      ],
    ],
    cause: "port",
    fix: "drain",
    explanation:
      "The rollout sent 25% of requests to port 8080 on the new pool. Its app listened on 8081, while a separate admin listener passed readiness checks. Stable has headroom for all requests, so removing canary traffic immediately stops the 502s.",
    follow:
      "Probe the actual serving port and gate traffic increases on a synthetic reservation.",
  },
  {
    id: "minutes",
    title: "The Missing Minutes",
    severity: 2,
    company: "Harbor Fleet",
    time: "06:15",
    brief:
      "Vessel positions freeze on the dispatch map while crews keep reporting fresh coordinates.",
    nodes: [
      ["Vessels", "Healthy"],
      ["Broker", "Healthy"],
      ["Processor", "Degraded"],
      ["Map store", "Healthy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
    metrics: [
      ["Map age", "12m"],
      ["Updates", "−98%"],
      ["Ingest", "Steady"],
    ],
    queries: [
      [
        "cold",
        "Logs",
        "Map store",
        "Read the write audit",
        "06:02:58  upsert vessel=42 OK\n06:15:00  no further writes for vessel=42\nRejected writes 0",
      ],
      [
        "broker",
        "Metrics",
        "Broker",
        "Check consumer progress",
        "Ingress 180/s · delivered 180/s\nConsumer lag 0 · unacknowledged 0",
      ],
      [
        "late",
        "Logs",
        "Processor",
        "Inspect discarded events",
        "06:15:00 vessel=42 event_time=06:14:59\nwindow closed · watermark=07:02:30\nDROP late_by=2851s",
      ],
      [
        "release",
        "Deployments",
        "Vessels",
        "Review fleet rollout",
        "06:02 pilot firmware on vessel 17 only\nClock source: GPS UTC → onboard wall clock",
      ],
      [
        "flow",
        "Traces",
        "Processor",
        "Follow one coordinate",
        "06:14:50 fix → broker 12ms → decode OK\n→ window check: expired → no upsert",
      ],
      [
        "clock",
        "Metrics",
        "Vessels",
        "Compare reported timestamps",
        "At 06:03 UTC · vessel 17 reports 07:03\nAll others within 2s of UTC\nPosition accuracy unchanged",
      ],
      [
        "store",
        "Metrics",
        "Map store",
        "Inspect store latency",
        "Read p95 4ms · write p95 6ms\nNo storage errors · capacity 34%",
      ],
      [
        "water",
        "Logs",
        "Processor",
        "Inspect window advancement",
        "06:03:00 max_event_time=07:03:00 source=17\nGlobal watermark = max_event_time − 30s\n06:03:00 closing windows through 07:02:30",
      ],
    ],
    causes: [
      [
        "backlog",
        "The broker stopped delivering updates",
        "Consumer lag stayed at zero and the processor received fixes.",
      ],
      ["clock", "A future timestamp closed valid event windows early", ""],
      [
        "gps",
        "Fleet-wide loss of GPS signal",
        "Fresh coordinates still arrived with normal accuracy.",
      ],
      [
        "schema",
        "A schema change broke coordinate decoding",
        "The processor successfully decoded the sample.",
      ],
      [
        "writes",
        "Map storage rejected writes",
        "Most events were discarded before any write was attempted.",
      ],
    ],
    fixes: [
      [
        "isolate",
        "Isolate skewed input, restore window state and replay valid fixes",
        "",
      ],
      [
        "speed",
        "Double broker throughput",
        "Delivery already matches ingress. The processor discards on time, not load.",
      ],
      [
        "cache",
        "Clear the dispatch browser cache",
        "The map store itself is missing updates.",
      ],
      [
        "replay",
        "Replay everything into the current window state",
        "The advanced watermark would reject those fixes again.",
      ],
    ],
    cause: "clock",
    fix: "isolate",
    explanation:
      "One pilot device reported an hour into the future. The processor used the latest event across the entire fleet to close windows, so ordinary coordinates looked late. Filtering that device before restoring a pre-jump checkpoint lets valid events replay into open windows.",
    follow:
      "Bound accepted clock skew, isolate watermarks by source and retain dropped events for recovery.",
  },
  {
    id: "shard",
    title: "The Last Partition",
    severity: 1,
    company: "Chorus Live",
    time: "21:30",
    brief:
      "Comments arrive minutes late during a live finale, yet most of the processing fleet sits idle.",
    nodes: [
      ["Viewers", "Healthy"],
      ["Chat API", "Healthy"],
      ["Stream", "Busy"],
      ["Workers", "Busy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
    metrics: [
      ["Chat delay", "148s"],
      ["Lag", "+2k/s"],
      ["Fleet CPU", "19%"],
    ],
    queries: [
      [
        "worker",
        "Metrics",
        "Workers",
        "Compare individual workers",
        "worker-7 CPU 100% · all others 11–14%\n16 workers assigned one partition each",
      ],
      [
        "traffic",
        "Metrics",
        "Chat API",
        "Compare message volume",
        "Total 4000/s · same as rehearsal\nFinale room accounts for 75% of messages",
      ],
      [
        "trace",
        "Traces",
        "Workers",
        "Follow a delayed comment",
        "POST 14ms → enqueue 3ms → wait on p7 148s\n→ moderation 1ms → broadcast 2ms",
      ],
      [
        "codec",
        "Logs",
        "Stream",
        "Inspect message failures",
        "21:30 decode_errors=0 dead_letters=0\nAll partitions writable",
      ],
      [
        "diff",
        "Deployments",
        "Chat API",
        "Compare producer settings",
        "21:25 routing key: user_id → room_id\nPartitions 16 · ordering required per author only",
      ],
      [
        "hot",
        "Logs",
        "Chat API",
        "Sample routing decisions",
        "room=finale user=11 → p7\nroom=finale user=24 → p7\nroom=finale user=89 → p7\nroom=lobby user=90 → p2",
      ],
      [
        "lag",
        "Metrics",
        "Stream",
        "Inspect per-partition lag",
        "p7  incoming 3000/s  drain 1000/s\np0–6,8–15  incoming <100/s each · lag 0",
      ],
      [
        "assignment",
        "Logs",
        "Workers",
        "Review consumer assignments",
        "All 16 partitions assigned continuously since 20:00\nOne active consumer allowed per partition",
      ],
    ],
    causes: [
      [
        "moderation",
        "Moderation slowed down",
        "Moderation took 1 ms after a 148-second queue wait.",
      ],
      [
        "loss",
        "Most consumers disconnected",
        "All 16 workers retained their assignments.",
      ],
      ["key", "Room-based routing overloaded one partition", ""],
      [
        "volume",
        "Fleet-wide overload from higher total traffic",
        "Total traffic matched rehearsal and fifteen workers had spare capacity.",
      ],
      [
        "decode",
        "Malformed comments blocked processing",
        "There were no decoding failures or dead letters.",
      ],
    ],
    fixes: [
      [
        "more",
        "Add consumers to the same group only",
        "Partition 7 still allows only one active consumer.",
      ],
      [
        "back",
        "Switch back to author keys with an ordered cutover and drain",
        "",
      ],
      [
        "filter",
        "Skip moderation on all rooms",
        "The queue dominates latency. This also removes a safety check.",
      ],
      [
        "restart",
        "Restart the busiest consumer repeatedly",
        "Restarting pauses the only consumer that can drain the backlog.",
      ],
    ],
    cause: "key",
    fix: "back",
    explanation:
      "When the producer switched to room IDs, three quarters of comments landed on partition 7. A single worker could drain only a third of that traffic. Buffering new comments during cutover, draining older messages and resuming with author keys spreads the load while preserving each author’s order.",
    follow:
      "Alert on maximum partition lag alongside fleet averages and load-test skewed room sizes.",
  },
];

const guides: Record<string, [Level, string, string]> = {
  phantom: ["Junior", "Databases", "release pool span errors"],
  echo: ["Mid-level", "Queues", "config retry span mix"],
  expiry: ["Mid-level", "Caching", "change keys miss sql"],
  drafts: ["Senior", "Distributed systems", "routes delay session browser"],
  canary: ["Junior", "Deployment", "probe canary refusal split"],
  minutes: ["Staff", "Data engineering", "release clock water late"],
  shard: ["Senior", "Queues", "diff hot lag worker"],
};
export const cases: Incident[] = originals.map((c) => {
  const [level, discipline, clues] = guides[c.id];
  return { ...c, level, discipline, key: clues.split(" ") };
});
import { additions } from "./catalog.ts";
export const packs: Record<string, string[]> = {
  Releases: ["training", "flag", "drain"],
  Capacity: ["quota", "prefetch", "bytes"],
  Data: ["format", "nulls", "cursor"],
};
export const practiceCases = additions.filter((c) =>
  Object.values(packs).some((ids) => ids.includes(c.id)),
);
cases.push(...additions.filter((c) => !practiceCases.includes(c)));
export const library = [...cases, ...practiceCases];
export function lookup(id: string) {
  return library.find((c) => c.id === id)!;
}
