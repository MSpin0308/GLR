-- Allow users to insert their own profile during signup
CREATE POLICY "Users can create own profile during signup" ON public.profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);