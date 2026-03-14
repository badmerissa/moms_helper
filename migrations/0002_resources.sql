-- Australian postpartum resources seed data

-- Mental health
INSERT OR IGNORE INTO resources (id, category, title, description, source_name, url, active, sort_order) VALUES
('r_mh_01', 'mental_health', 'Edinburgh Postnatal Depression Scale (EPDS)', 'A validated 10-question screening tool for postnatal depression — take it and share results with your GP.', 'Beyond Blue', 'https://www.beyondblue.org.au/mental-health/postnatal-depression', 1, 10),
('r_mh_02', 'mental_health', 'PANDA Helpline', 'Perinatal Anxiety & Depression Australia — free, confidential support for new parents. Call 1300 726 306.', 'PANDA', 'https://panda.org.au', 1, 20),
('r_mh_03', 'mental_health', 'Beyond Blue — New Parents', 'Information and support for anxiety and depression during pregnancy and after birth.', 'Beyond Blue', 'https://www.beyondblue.org.au/who-does-it-affect/pregnancy-and-new-parents', 1, 30),
('r_mh_04', 'mental_health', 'Postpartum Support International', 'Global resource for postpartum depression, anxiety, OCD, psychosis and PTSD after birth.', 'PSI', 'https://postpartum.net', 1, 40),
('r_mh_05', 'mental_health', 'Lifeline Crisis Support', 'If you are in crisis or need to talk to someone right now — call 13 11 14 (24/7).', 'Lifeline Australia', 'https://www.lifeline.org.au', 1, 50),
('r_mh_06', 'mental_health', 'MindMum', 'Online CBT-based program designed specifically for postnatal depression and anxiety.', 'MindMum', 'https://mindmum.com.au', 1, 60),
('r_mh_07', 'mental_health', 'Understanding Postnatal Anxiety', 'Many new mums experience anxiety after birth — this article explains what it looks like and how to get help.', 'PANDA', 'https://panda.org.au/articles/postnatal-anxiety', 1, 70);

-- Physical recovery
INSERT OR IGNORE INTO resources (id, category, title, description, source_name, url, active, sort_order) VALUES
('r_pr_01', 'physical_recovery', 'Postpartum Physical Recovery Guide', 'What to expect in your body in the first 6 weeks — bleeding, pain, and healing timelines.', 'Healthdirect Australia', 'https://www.healthdirect.gov.au/postnatal-care', 1, 10),
('r_pr_02', 'physical_recovery', 'Breastfeeding Support', 'Help with latching, supply, pain, and challenges — Australian Breastfeeding Association 24/7 helpline 1800 686 268.', 'Australian Breastfeeding Association', 'https://www.breastfeeding.asn.au', 1, 20),
('r_pr_03', 'physical_recovery', 'Managing Postpartum Pain', 'Safe pain relief options after birth and when to seek medical attention.', 'Royal Australian College of General Practitioners', 'https://www.racgp.org.au', 1, 30),
('r_pr_04', 'physical_recovery', 'Sleep Deprivation in New Parents', 'How to cope with broken sleep — evidence-based strategies that actually help.', 'Sleep Health Foundation', 'https://www.sleephealthfoundation.org.au/sleep-topics/sleep-deprivation.html', 1, 40),
('r_pr_05', 'physical_recovery', 'Pelvic Floor Recovery', 'Why the pelvic floor matters after birth and how to safely start rehabilitation.', 'Continence Foundation of Australia', 'https://www.continence.org.au/pages/pelvic-floor.html', 1, 50);

-- Your body
INSERT OR IGNORE INTO resources (id, category, title, description, source_name, url, active, sort_order) VALUES
('r_yb_01', 'your_body', 'Postpartum Hormones Explained', 'The hormonal rollercoaster after birth — what changes, why it happens, and when it usually settles.', 'Jean Hailes for Women''s Health', 'https://jeanhailes.org.au/health-a-z/periods-hormones/postpartum-hormones', 1, 10),
('r_yb_02', 'your_body', 'Postpartum Hair Loss', 'Losing hair after having a baby is very common — here''s what''s happening and what helps.', 'Jean Hailes for Women''s Health', 'https://jeanhailes.org.au/health-a-z/skin-hair-nails/hair-loss', 1, 20),
('r_yb_03', 'your_body', 'Nutrition for New Mums', 'Eating well when you''re short on time — key nutrients to prioritise in the postpartum period.', 'Dietitians Australia', 'https://dietitiansaustralia.org.au/health-advice/pregnancy-and-postnatal-nutrition', 1, 30),
('r_yb_04', 'your_body', 'Contraception After Birth', 'Your options for contraception after having a baby, including breastfeeding-safe choices.', 'Family Planning Australia', 'https://www.fpnsw.org.au/health-information/contraception', 1, 40),
('r_yb_05', 'your_body', 'Your 6-Week Check — What to Expect', 'What happens at your postnatal check and what questions to ask your GP or midwife.', 'Healthdirect Australia', 'https://www.healthdirect.gov.au/postnatal-check', 1, 50);

-- Getting help
INSERT OR IGNORE INTO resources (id, category, title, description, source_name, url, active, sort_order) VALUES
('r_gh_01', 'getting_help', 'How to Talk to Your GP About How You''re Feeling', 'It can be hard to bring up mental health with a doctor — here are specific phrases and approaches that help.', 'PANDA', 'https://panda.org.au/articles/how-to-talk-to-your-gp', 1, 10),
('r_gh_02', 'getting_help', 'What to Ask Your Midwife or Maternal Child Health Nurse', 'Questions to ask at your home visits and community health appointments.', 'Raising Children Network', 'https://raisingchildren.net.au/newborns/health-daily-care/health-care/visiting-mchn', 1, 20),
('r_gh_03', 'getting_help', 'When to Seek Urgent Care', 'Warning signs that need same-day or emergency medical attention in the postpartum period.', 'Royal Women''s Hospital', 'https://www.thewomens.org.au/health-information/pregnancy-and-birth/postnatal-care', 1, 30),
('r_gh_04', 'getting_help', 'Home Visiting Midwifery Services in Australia', 'Find a community midwife or maternal child health nurse in your area.', 'Australian College of Midwives', 'https://www.midwives.org.au', 1, 40),
('r_gh_05', 'getting_help', 'Asking for Help — Why It''s So Hard (and How to Do It Anyway)', 'The cultural and social barriers that make it hard to ask for support, and practical ways to break through.', 'PANDA', 'https://panda.org.au/articles/asking-for-help', 1, 50),
('r_gh_06', 'getting_help', 'Services Australia — Parenting Payment', 'Financial support available for new parents, including Parenting Payment and other Centrelink payments.', 'Services Australia', 'https://www.servicesaustralia.gov.au/parenting-payment', 1, 60);
