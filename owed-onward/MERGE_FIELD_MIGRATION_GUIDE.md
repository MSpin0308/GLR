# Company Name Merge Field Migration Guide

## Overview

The document generation system now supports **two distinct company names**:
1. **Creditor Company** - The original judgment holder (the organization submitting the case)
2. **Assignee Company** - Great Lakes Recovery Solutions (who enforces the judgment)

## Available Merge Fields

### Assignee (Great Lakes Recovery Solutions)
```
{{assignee_company_name}}    - "Great Lakes Recovery Solutions"
{{assignee_address}}          - Your business address
{{assignee_phone}}            - Your business phone
{{assignee_email}}            - Your business email
```

### Creditor (Original Judgment Holder)
```
{{creditor_company_name}}     - The submitting organization's name
{{creditor_company_address}}  - The submitting organization's address
{{creditor_company_city}}     - The submitting organization's city
{{creditor_company_state}}    - The submitting organization's state
{{creditor_company_zip_code}} - The submitting organization's ZIP
```

### Backward Compatibility
```
{{company_name}}    - Defaults to assignee_company_name
{{company_address}} - Defaults to assignee_address
{{company_phone}}   - Defaults to assignee_phone
{{company_email}}   - Defaults to assignee_email
```

## Template Update Guidelines

### Documents That Should Use `{{assignee_company_name}}`
These are documents where **Great Lakes Recovery Solutions** is the party:

✅ **Assignment of Judgment** - You are the assignee
✅ **Wage Garnishment Orders** - You are enforcing
✅ **Bank Levies** - You are enforcing
✅ **Property Liens** - You are filing
✅ **Collection Letters** - You are sending
✅ **Payment Plan Agreements** - You are the creditor
✅ **Satisfaction & Lien Release** - You are releasing
✅ **Notice of Assignment** - You are the new creditor
✅ **Debtor Communication** - You are contacting them

### Documents That Should Use `{{creditor_company_name}}`
These are documents that reference the **original judgment holder**:

⚠️ **Pre-Assignment Documents** - Before transfer
⚠️ **Historical References** - Original creditor info
⚠️ **Acknowledgment Forms** - Showing who assigned it

### Documents That May Use Both
Some documents reference both parties:

📋 **Assignment of Judgment**
```
Original Creditor: {{creditor_company_name}}
Assignee: {{assignee_company_name}}
```

📋 **Notice to Debtor**
```
This judgment was originally held by {{creditor_company_name}}
and is now owned by {{assignee_company_name}}.
```

## How to Update Your Templates

### Step 1: Identify the Document Type
Determine whether the document is:
- Pre-assignment (use `creditor_company_name`)
- Post-assignment (use `assignee_company_name`)
- References both parties (use both fields)

### Step 2: Update the Word Template
1. Open the `.docx` file from Supabase storage
2. Use Find & Replace:
   - Find: `{{company_name}}`
   - Replace with: `{{assignee_company_name}}` or `{{creditor_company_name}}`
3. Save the updated template
4. Re-upload to Supabase storage (same path)

### Step 3: Update the Database Record
Update the `merge_fields` array in `document_templates`:

```sql
UPDATE document_templates
SET merge_fields = jsonb_set(
  merge_fields - 'company_name',
  '{assignee_company_name}',
  'true'
)
WHERE id = 'template-id';
```

## Managing Business Information

### Admin Interface
Navigate to: **Admin Dashboard → Business Settings** (`/admin/business-settings`)

Update:
- Business Name
- Business Address
- Business Phone
- Business Email

These values populate the `{{assignee_*}}` merge fields.

### System Settings Table
Business information is stored in `system_settings`:
- `business_name`
- `business_address`
- `business_phone`
- `business_email`

### Edge Function
The `generate-document` edge function automatically:
1. Fetches system settings for assignee info
2. Fetches organization data for creditor info
3. Provides both sets of merge fields
4. Defaults backward-compatible fields to assignee

## Current Template Inventory

### Templates Requiring Review
Based on the database, these templates exist and may need updating:

1. **Assignment of Judgment** - Use BOTH
2. **Wage Garnishment** - Use assignee
3. **Bank Levy** - Use assignee
4. **Property Lien** - Use assignee
5. **Notice to Debtor** - Use assignee
6. **Collection Letters** - Use assignee
7. **Payment Plan Agreement** - Use assignee
8. **Satisfaction & Release** - Use assignee

### Query to Find All Templates
```sql
SELECT id, name, category, document_type, state
FROM document_templates
WHERE is_active = true
ORDER BY category, name;
```

## Testing Your Changes

1. **Generate a test document** using the DocumentGenerator component
2. **Verify merge fields** populated correctly:
   - Assignee fields show "Great Lakes Recovery Solutions"
   - Creditor fields show the organization name
3. **Check formatting** in the generated DOCX
4. **Test edge cases** (missing data, special characters)

## Troubleshooting

### Issue: Merge field shows "N/A" or "[To Be Added]"
**Solution**: Update business settings in Admin → Business Settings

### Issue: Wrong company name appears
**Solution**: Check if template uses correct merge field (`assignee_` vs `creditor_`)

### Issue: Template won't generate
**Solution**: Verify merge field syntax in Word template (must be `{{field_name}}` with double braces)

### Issue: Duplicate property error
**Solution**: Edge function was updated to prevent duplicates. Redeploy if needed.

## Migration Checklist

- [ ] Update Business Settings with company information
- [ ] Review each active template in database
- [ ] Identify which templates need assignee vs creditor fields
- [ ] Update Word templates with correct merge fields
- [ ] Update database merge_fields arrays
- [ ] Test generation for each template type
- [ ] Verify documents in different states (MI, IN, IL, WI, MN)
- [ ] Check edge cases (missing data, special characters)
- [ ] Document any custom templates created

## Support

For questions or issues with merge field migration:
1. Check the edge function logs in Lovable Cloud
2. Review the `generate-document` edge function code
3. Inspect the `system_settings` table for business info
4. Test with the DocumentGenerator component

---

**Last Updated**: Implementation of two-company merge field system
**Next Review**: After testing all template types
