import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.*;
import java.sql.*;
import java.time.Instant;
import java.util.*;
import org.springframework.boot.context.config.ConfigDataEnvironmentPostProcessor;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.*;

/** One-time, explicitly approved demo reset. Refuses any baseline other than the reviewed one. */
public class ApplyDemoData {
    static final JsonMapper JSON = JsonMapper.builder().build();
    static final UUID OWNER = UUID.fromString("96e3cf2d-2934-40d4-8a25-a51e86eb54a4");
    static final List<String> DELETE_ORDER = List.of("invoice_requests", "invoices", "stock_movements",
            "order_assignments", "curtains", "orders", "customer_addresses", "customer_information",
            "materials", "suppliers", "user_roles", "users");
    static final List<String> INSERT_ORDER = List.of("users", "user_roles", "customer_information",
            "customer_addresses", "suppliers", "materials", "orders", "curtains", "order_assignments",
            "stock_movements", "invoice_requests", "invoices");
    static final Map<String, Integer> BEFORE = Map.ofEntries(
            Map.entry("users",2), Map.entry("user_roles",2), Map.entry("roles",4),
            Map.entry("permissions",16), Map.entry("role_permissions",33), Map.entry("flyway_schema_history",7),
            Map.entry("customer_information",1), Map.entry("customer_addresses",2), Map.entry("suppliers",1),
            Map.entry("materials",2), Map.entry("orders",2), Map.entry("curtains",3),
            Map.entry("order_assignments",4), Map.entry("stock_movements",1),
            Map.entry("invoice_requests",0), Map.entry("invoices",1));
    static void check(boolean condition, String code) {
        if (!condition) throw new IllegalStateException(code);
    }
    static String table(String name) {
        check(BEFORE.containsKey(name), "UNAPPROVED_TABLE");
        return "public.\"" + name + "\"";
    }
    static void privateFile(Path path, String data) throws Exception {
        Files.createFile(path, PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------")));
        Files.writeString(path, data, StandardCharsets.UTF_8);
        try (var channel = java.nio.channels.FileChannel.open(path, StandardOpenOption.WRITE)) { channel.force(true); }
    }
    static String hash(String data) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data.getBytes(StandardCharsets.UTF_8)));
    }
    static long count(Connection c, String query) throws SQLException {
        try (var s=c.createStatement(); var r=s.executeQuery(query)) { r.next(); return r.getLong(1); }
    }
    static ArrayNode rows(Connection c, String query) throws Exception {
        try (var s=c.createStatement(); var r=s.executeQuery(
                "SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text FROM ("+query+") t")) {
            r.next(); return (ArrayNode) JSON.readTree(r.getString(1));
        }
    }
    static ObjectNode snapshot(Connection c) throws Exception {
        ObjectNode node=JSON.createObjectNode();
        for (String name:new TreeSet<>(BEFORE.keySet())) node.set(name,rows(c,"SELECT * FROM "+table(name)));
        return node;
    }
    static ObjectNode schema(Connection c) throws Exception {
        ObjectNode node=JSON.createObjectNode();
        node.set("columns", rows(c,"SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public'"));
        node.set("constraints", rows(c,"SELECT conrelid::regclass::text AS table_name,conname,pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE connamespace='public'::regnamespace"));
        node.set("indexes", rows(c,"SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='public'"));
        return node;
    }
    static JsonNode ownerRow(Connection c) throws Exception {
        return rows(c,"SELECT * FROM public.users WHERE id='"+OWNER+"'");
    }
    static JsonNode ownerRoles(Connection c) throws Exception {
        return rows(c,"SELECT * FROM public.user_roles WHERE user_id='"+OWNER+"'");
    }
    static void assertZero(Connection c, String code, String sql) throws Exception {
        check(count(c,sql)==0,code);
    }
    public static void main(String[] args) throws Exception {
        if (args.length==1 && args[0].equals("--read-tax")) {
            var config=new StandardEnvironment(); ConfigDataEnvironmentPostProcessor.applyTo(config);
            System.out.println(Double.parseDouble(config.getProperty("cbms.tax-rate","0.10")));
            return;
        }
        if (args.length!=2 || !args[0].equals("--apply-approved")) {
            System.out.println("Usage: ApplyDemoData --apply-approved /absolute/path/to/demo-data-manifest.json");
            System.exit(2);
        }
        Path manifest=Path.of(args[1]).toAbsolutePath();
        String originalSeed=Files.readString(manifest);
        ObjectNode seed=(ObjectNode)JSON.readTree(originalSeed);
        check(seed.path("status").asString().equals("prepared_for_approved_reset"),"INVALID_SEED_STATUS");
        ObjectNode data=(ObjectNode)seed.get("tables");
        check(new HashSet<>(INSERT_ORDER).equals(new HashSet<>(data.propertyNames())),"SEED_TABLE_SET_MISMATCH");
        var env=new StandardEnvironment(); ConfigDataEnvironmentPostProcessor.applyTo(env);
        String url=env.getProperty("spring.datasource.url");
        check(url!=null && url.startsWith("jdbc:postgresql:"),"EXPECTED_POSTGRESQL_DATASOURCE");
        double tax=Double.parseDouble(env.getProperty("cbms.tax-rate","0.10"));
        check(Math.abs(tax-seed.path("tax_rate").asDouble())<1e-10,"TAX_CONFIGURATION_CHANGED");
        String stamp=Instant.now().toString().replace(":","-");
        Path backup=Path.of(System.getProperty("user.home"),".local","state","cbms","backups","demo-reset-"+stamp);
        boolean committed=false;
        try (Connection c=DriverManager.getConnection(url,env.getProperty("spring.datasource.username"),env.getProperty("spring.datasource.password"))) {
            c.setAutoCommit(false);
            c.setTransactionIsolation(Connection.TRANSACTION_SERIALIZABLE);
            try {
                try(var s=c.createStatement()) {
                    s.execute("SET LOCAL lock_timeout='5s'"); s.execute("SET LOCAL statement_timeout='30s'");
                    s.execute("LOCK TABLE "+String.join(",",new TreeSet<>(BEFORE.keySet()).stream().map(ApplyDemoData::table).toList())+" IN SHARE ROW EXCLUSIVE MODE");
                }
                Set<String> actualTables=new TreeSet<>();
                for(JsonNode row: rows(c,"SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'")) actualTables.add(row.path("table_name").asString());
                check(actualTables.equals(BEFORE.keySet()),"DATABASE_TABLE_SET_CHANGED");
                ObjectNode baseline=snapshot(c), oldSchema=schema(c);
                for(var entry:BEFORE.entrySet()) check(baseline.path(entry.getKey()).size()==entry.getValue(),"BASELINE_COUNT_CHANGED_"+entry.getKey());
                JsonNode oldOwner=ownerRow(c),oldOwnerRoles=ownerRoles(c);
                check(oldOwner.size()==1 && oldOwner.get(0).path("phone").asString().equals("0354023611") && oldOwner.get(0).path("status").asString().equals("WORKING"),"OWNER_CHANGED");
                check(oldOwnerRoles.size()==1 && oldOwnerRoles.get(0).path("role_id").asString().equals("d9b925dd-f6d4-423a-9103-d086173a2ba4"),"OWNER_ROLE_CHANGED");
                JsonNode approvedRbac=JSON.readTree(Files.readString(manifest.getParent().resolve("rbac-permission-application.json")));
                Set<String> actualPermissions=new HashSet<>(),expectedPermissions=new HashSet<>();
                for(JsonNode p:baseline.path("permissions")) actualPermissions.add(p.path("id").asString()+":"+p.path("name").asString());
                for(JsonNode p:approvedRbac.path("created_permissions")) expectedPermissions.add(p.path("id").asString()+":"+p.path("name").asString());
                for(JsonNode p:approvedRbac.path("baseline").path("permissions")) expectedPermissions.add(p.path("id").asString()+":"+p.path("name").asString());
                check(actualPermissions.equals(expectedPermissions),"RBAC_BASELINE_CHANGED");
                Files.createDirectories(backup,PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rwx------")));
                ObjectNode saved=JSON.createObjectNode(); saved.put("created_at",stamp); saved.put("datasource_fingerprint_sha256",hash(url));
                saved.set("schema",oldSchema); saved.set("tables",baseline);
                String backupText=JSON.writerWithDefaultPrettyPrinter().writeValueAsString(saved)+"\n";
                privateFile(backup.resolve("before.json"),backupText);
                privateFile(backup.resolve("before.sha256"),hash(backupText)+"  before.json\n");
                String readBack=Files.readString(backup.resolve("before.json"));
                check(hash(readBack).equals(hash(backupText)) && JSON.readTree(readBack).equals(saved),"BACKUP_ROUNDTRIP_FAILED");
                for(String name:BEFORE.keySet()) {
                    try(var s=c.prepareStatement("SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text FROM json_populate_recordset(NULL::"+table(name)+",?::json) t")) {
                        s.setString(1,JSON.writeValueAsString(baseline.path(name)));
                        try(var r=s.executeQuery()) { r.next(); check(JSON.readTree(r.getString(1)).equals(baseline.path(name)),"BACKUP_TYPED_RESTORE_CHECK_FAILED_"+name); }
                    }
                }
                System.out.println("BACKUP_VERIFIED_BEFORE_ANY_DELETE");
                var encoder=new BCryptPasswordEncoder(); var random=new SecureRandom(); ArrayNode credentials=JSON.createArrayNode();
                for(JsonNode user:data.path("users")) {
                    byte[] bytes=new byte[18]; random.nextBytes(bytes);
                    String password=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
                    ((ObjectNode)user).put("password",encoder.encode(password));
                    ObjectNode cred=credentials.addObject(); cred.put("id",user.path("id").asString()); cred.put("name",user.path("name").asString());
                    cred.put("phone",user.path("phone").asString()); cred.put("password",password);
                    cred.put("role",seed.path("employee_roles").path(user.path("id").asString()).asString());
                }
                privateFile(backup.resolve("demo-credentials.json"),JSON.writerWithDefaultPrettyPrinter().writeValueAsString(credentials)+"\n");
                for(String name:DELETE_ORDER) {
                    boolean partial=name.equals("users") || name.equals("user_roles");
                    String sql="DELETE FROM "+table(name)+(partial ? " WHERE "+(name.equals("users")?"id":"user_id")+"<>?" : "");
                    try(var s=c.prepareStatement(sql)) {
                        if(partial) s.setObject(1,OWNER);
                        check(s.executeUpdate()==BEFORE.get(name)-(partial?1:0),"DELETE_COUNT_MISMATCH_"+name);
                    }
                }
                for(String name:INSERT_ORDER) {
                    try(var s=c.prepareStatement("INSERT INTO "+table(name)+" SELECT * FROM json_populate_recordset(NULL::"+table(name)+",?::json)")) {
                        s.setString(1,JSON.writeValueAsString(data.path(name)));
                        check(s.executeUpdate()==data.path(name).size(),"INSERT_COUNT_MISMATCH_"+name);
                    }
                }
                ObjectNode after=snapshot(c);
                for(String name:INSERT_ORDER) check(after.path(name).size()==data.path(name).size()+((name.equals("users")||name.equals("user_roles"))?1:0),"AFTER_COUNT_MISMATCH_"+name);
                for(String name:List.of("roles","permissions","role_permissions","flyway_schema_history")) check(after.path(name).equals(baseline.path(name)),"PRESERVED_TABLE_CHANGED_"+name);
                check(ownerRow(c).equals(oldOwner) && ownerRoles(c).equals(oldOwnerRoles),"PRESERVED_OWNER_CHANGED");
                check(schema(c).equals(oldSchema),"SCHEMA_CHANGED");
                assertZero(c,"ADDRESS_CUSTOMER_MISMATCH","SELECT count(*) FROM orders o JOIN customer_addresses a ON a.id=o.customer_address_id WHERE a.customer_id<>o.customer_id OR NOT a.is_active");
                assertZero(c,"INVALID_CURTAIN","SELECT count(*) FROM curtains WHERE width<=0 OR height<=0");
                assertZero(c,"INVALID_ASSIGNMENT","SELECT count(*) FROM (SELECT order_id,count(*) n,count(DISTINCT role) kinds FROM order_assignments GROUP BY order_id) t WHERE n<>3 OR kinds<>3");
                assertZero(c,"EMPLOYEE_ROLE_MISMATCH","SELECT count(*) FROM order_assignments a WHERE a.role IN ('SEWER','INSTALLER') AND NOT EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=a.user_id AND r.name=CASE a.role WHEN 'SEWER' THEN 'Thợ may' ELSE 'Thợ lắp đặt' END)");
                assertZero(c,"INVENTORY_UNBALANCED","SELECT count(*) FROM materials m WHERE m.quantity<0 OR abs(m.quantity-COALESCE((SELECT sum(CASE s.type WHEN 'IN' THEN s.quantity ELSE -s.quantity END) FROM stock_movements s WHERE s.material_id=m.id),0))>0.000001");
                assertZero(c,"NEGATIVE_HISTORICAL_INVENTORY","SELECT count(*) FROM (SELECT sum(CASE type WHEN 'IN' THEN quantity ELSE -quantity END) OVER(PARTITION BY material_id ORDER BY created_at,id ROWS UNBOUNDED PRECEDING) balance FROM stock_movements) t WHERE balance<0");
                assertZero(c,"INVALID_STOCK_OUT","SELECT count(*) FROM stock_movements s JOIN orders o ON o.id=s.order_id WHERE s.type='OUT' AND (o.status IN ('ORDERED','CANCELED') OR s.created_at<o.created_at)");
                assertZero(c,"INVALID_INVOICE","SELECT count(*) FROM invoices i JOIN orders o ON o.id=i.order_id WHERE o.status<>'COMPLETED' OR i.customer_id<>o.customer_id OR NOT EXISTS(SELECT 1 FROM invoice_requests r WHERE r.order_id=o.id AND r.requested_at<=i.issued_at) OR abs(i.subtotal-COALESCE((SELECT sum(s.quantity*m.price) FROM stock_movements s JOIN materials m ON m.id=s.material_id WHERE s.order_id=o.id AND s.type='OUT'),0))>0.005 OR abs(i.total-round((round((i.subtotal*(1+i.tax_rate))::numeric,2)*(1-i.discount/100))::numeric,2))>0.005");
                assertZero(c,"INVALID_STATUS_DISTRIBUTION","SELECT count(*) FROM (SELECT status,count(*) n FROM orders GROUP BY status) t WHERE n<>3");
                assertZero(c,"FUTURE_EVENT","SELECT count(*) FROM (SELECT created_at t FROM orders UNION ALL SELECT created_at FROM stock_movements UNION ALL SELECT assigned_at FROM order_assignments UNION ALL SELECT requested_at FROM invoice_requests UNION ALL SELECT issued_at FROM invoices) t WHERE t.t>CURRENT_TIMESTAMP");
                ObjectNode report=JSON.createObjectNode(); report.put("status","validated_pending_commit"); report.put("approved_by_user",true);
                report.put("backup_directory",backup.toString()); report.put("backup_sha256",hash(backupText)); report.put("seed_manifest_sha256",hash(originalSeed));
                report.put("preserved_owner",true); report.put("preserved_rbac",true); report.put("preserved_schema_and_flyway",true);
                report.put("tax_rate",tax); report.put("validation","Counts, constraints, owner, RBAC, schema, assignments, addresses, stock balances, stock chronology, invoices, status distribution and dates passed");
                ObjectNode counts=report.putObject("counts"); for(String name:BEFORE.keySet()) counts.put(name,after.path(name).size());
                privateFile(backup.resolve("validated-before-commit.json"),JSON.writerWithDefaultPrettyPrinter().writeValueAsString(report)+"\n");
                c.commit(); committed=true;
                report.put("status","committed_verified"); report.put("committed_at",Instant.now().toString());
                Files.writeString(manifest.getParent().resolve("demo-data-application.json"),JSON.writerWithDefaultPrettyPrinter().writeValueAsString(report)+"\n");
                System.out.println("DEMO_RESET_COMMITTED"); System.out.println("Backup directory: "+backup);
                System.out.println("Credentials: "+backup.resolve("demo-credentials.json"));
                System.out.println("Preserved owner, role catalogue, permissions, role links, schema and Flyway history; all validations passed.");
            } catch(Exception ex) {
                if(!committed)c.rollback();
                System.err.println(committed?"POST_COMMIT_REPORT_FAILED_REVIEW_DATABASE_DO_NOT_REPEAT":"RESET_FAILED_ROLLED_BACK");
                System.err.println("Failure type="+ex.getClass().getSimpleName()+(ex instanceof SQLException sq?" SQLState="+sq.getSQLState():" validation="+ex.getMessage()));
                System.exit(1);
            }
        }
    }
}
