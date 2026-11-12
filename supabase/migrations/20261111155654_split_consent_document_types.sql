alter type public.document_type rename value 'informed_consent' to 'informed_consent_english';
alter type public.document_type rename value 'assent_parental_consent' to 'assent_form';
alter type public.document_type add value 'informed_consent_local' after 'informed_consent_english';
alter type public.document_type add value 'parental_consent' after 'assent_form';
