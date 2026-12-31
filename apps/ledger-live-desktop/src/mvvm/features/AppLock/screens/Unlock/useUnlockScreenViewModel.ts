import { useCallback, useEffect, useRef, useState } from "react";
import type React from "react";
import { useHardResetConfirmLabels } from "@features/flow-settings/web";
import { PasswordIncorrectError } from "@ledgerhq/live-common/errors";
import { trackPage } from "@shared/analytics";
import { getEnv } from "@shared/env";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { fetchAccounts } from "~/renderer/actions/accounts";
import { fetchAgentIntentIdentity } from "~/renderer/actions/agentIntentIdentity";
import { unlock } from "~/renderer/actions/application";
import { themeSelector } from "~/renderer/actions/general";
import { fetchTrustchain } from "~/renderer/actions/trustchain";
import { isLocked as isLockedSelector } from "~/renderer/reducers/application";
import { useHardReset } from "~/renderer/reset";
import { hasBeenDecrypted, isEncryptionKeyCorrect, setEncryptionKey } from "~/renderer/storage";
import { restoreSponsoredRents } from "~/renderer/sponsoredRents";
import type { UnlockScreenViewModel } from "./types";

export function useUnlockScreenViewModel(): UnlockScreenViewModel {
  const dispatch = useDispatch();
  const hardReset = useHardReset();
  const hardResetLabels = useHardResetConfirmLabels();
  const isLocked = useSelector(isLockedSelector);
  const theme = useSelector(themeSelector);
  const isLogoAnimationDisabled = !!getEnv("PLAYWRIGHT_RUN");

  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [hasWrongPassword, setHasWrongPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isHardResetOpen, setIsHardResetOpen] = useState(false);
  const [isHardResetting, setIsHardResetting] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);

  const onPasswordChange = useCallback((value: string) => {
    if (isSubmittingRef.current) return;
    setPassword(value);
    setHasWrongPassword(false);
  }, []);

  const onTogglePasswordVisibility = useCallback(() => {
    setIsPasswordVisible(prev => !prev);
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (password.length === 0 || isSubmittingRef.current) return;

      isSubmittingRef.current = true;
      setIsSubmitting(true);

      try {
        const isAccountDecrypted = await hasBeenDecrypted();
        // Restored once the password is known good, whatever loads after: an attempt that failed
        // after decrypting leaves the next one on the second branch. Restoring again keeps the
        // rents held in memory.
        if (!isAccountDecrypted) {
          await setEncryptionKey(password);
          restoreSponsoredRents();
          await dispatch(fetchAccounts());
          await dispatch(fetchTrustchain());
        } else if (await isEncryptionKeyCorrect(password)) {
          restoreSponsoredRents();
        } else {
          throw new PasswordIncorrectError();
        }
        await dispatch(fetchAgentIntentIdentity());
        dispatch(unlock());
      } catch {
        setHasWrongPassword(true);
      } finally {
        setPassword("");
        setIsPasswordVisible(false);
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [dispatch, password],
  );

  const onOpenHardReset = useCallback(() => {
    trackPage(
      { category: "Modal", name: "HardReset" },
      { updateRoutes: true, refreshSource: true },
    );
    setIsHardResetOpen(true);
  }, []);

  const onCloseHardReset = useCallback(() => {
    setIsHardResetOpen(false);
  }, []);

  const onConfirmHardReset = useCallback(async () => {
    setIsHardResetting(true);
    try {
      await hardReset();
    } catch {
      setIsHardResetting(false);
    }
  }, [hardReset]);

  useEffect(() => {
    if (!isLocked || isHardResetOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target !== document.body) return;
      inputRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isHardResetOpen, isLocked]);

  return {
    isLocked,
    theme,
    isLogoAnimationDisabled,
    inputRef,
    password,
    isPasswordVisible,
    hasWrongPassword,
    isSubmitting,
    isSubmitEnabled: password.length > 0 && !isSubmitting,
    isHardResetOpen,
    isHardResetting,
    hardResetLabels,
    onPasswordChange,
    onTogglePasswordVisibility,
    onSubmit,
    onOpenHardReset,
    onCloseHardReset,
    onConfirmHardReset,
  };
}
