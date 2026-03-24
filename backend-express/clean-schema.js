const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, 'prisma', 'schema.prisma');
let content = fs.readFileSync(schemaPath, 'utf8');

// 1. Replace Unsupported("uuid") and Unsupported("json") with String
content = content.replace(/Unsupported\("uuid"\)/g, 'String');
content = content.replace(/Unsupported\("json"\)/g, 'String');
content = content.replace(/DateTime\??/g, 'String');
content = content.replace(/Decimal\??/g, 'Float');
content = content.replace(/Float\??/g, 'Float');
content = content.replace(/Int\??/g, 'Int');
content = content.replace(/Boolean\??/g, 'String'); // Change Boolean to String too just in case


// 2. Remove @default(now()) from String fields
content = content.replace(/String\s+@default\(now\(\)\)/g, 'String');
content = content.replace(/String\?\s+@default\(now\(\)\)/g, 'String?');

// 3. Remove Boolean defaults from String fields
content = content.replace(/String\s+@default\(false\)/g, 'String');
content = content.replace(/String\s+@default\(true\)/g, 'String');
content = content.replace(/String\?\s+@default\(false\)/g, 'String?');
content = content.replace(/String\?\s+@default\(true\)/g, 'String?');

// 4. Remove dbgenerated for tags
content = content.replace(/@default\(dbgenerated\("'.*'"\)\)/g, '');

// 2. Remove @@ignore
content = content.replace(/\s+@@ignore/g, '');

// 3. Remove the comments about missing unique identifier
content = content.replace(/\/\/\/ The underlying table does not contain a valid unique identifier and can therefore currently not be handled by Prisma Client\./g, '');

// 4. Fix specific model IDs that might be missing @id if they were ignored
// Most models already had @id but were ignored because of Unsupported types.
// The db pull actually added @id to most of them even if they were Unsupported.

fs.writeFileSync(schemaPath, content);
console.log('schema.prisma cleaned up');
