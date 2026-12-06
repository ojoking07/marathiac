ALTER TABLE public.word_meanings ADD COLUMN word_level INT NOT NULL DEFAULT 2;
ALTER TABLE public.word_progress ADD COLUMN word_level INT NOT NULL DEFAULT 2;

UPDATE public.word_meanings SET word_level = 1;
UPDATE public.word_progress SET word_level = 1;

ALTER TABLE public.word_meanings DROP CONSTRAINT word_meanings_user_id_word_id_key;
ALTER TABLE public.word_meanings ADD CONSTRAINT word_meanings_user_id_word_level_key UNIQUE (user_id, word_id, word_level);

ALTER TABLE public.word_progress DROP CONSTRAINT word_progress_user_id_word_id_key;
ALTER TABLE public.word_progress ADD CONSTRAINT word_progress_user_id_word_level_key UNIQUE (user_id, word_id, word_level);