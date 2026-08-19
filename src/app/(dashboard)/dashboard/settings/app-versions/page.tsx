"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw, Save, Smartphone } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getAppVersionConfig,
  updateAppVersionConfig,
  type AppVersionConfig,
} from "@/lib/api/endpoints/app-config";
import { queryKeys } from "@/lib/queries/keys";

const semverField = z
  .string()
  .trim()
  .regex(/^\d+\.\d+\.\d+$/, "Use semver format, e.g. 1.0.7");

const appVersionsFormSchema = z.object({
  iosMinVersion: semverField,
  iosLatestVersion: semverField,
  iosStoreUrl: z.string().trim(),
  iosTestflightMinVersion: semverField,
  iosTestflightLatestVersion: semverField,
  iosTestflightUrl: z.string().trim(),
  androidMinVersion: semverField,
  androidLatestVersion: semverField,
  androidStoreUrl: z.string().trim(),
  androidInternalMinVersion: semverField,
  androidInternalLatestVersion: semverField,
});

type AppVersionsFormValues = z.infer<typeof appVersionsFormSchema>;

function toFormValues(config: AppVersionConfig): AppVersionsFormValues {
  return {
    iosMinVersion: config.iosMinVersion,
    iosLatestVersion: config.iosLatestVersion,
    iosStoreUrl: config.iosStoreUrl,
    iosTestflightMinVersion: config.iosTestflightMinVersion,
    iosTestflightLatestVersion: config.iosTestflightLatestVersion,
    iosTestflightUrl: config.iosTestflightUrl,
    androidMinVersion: config.androidMinVersion,
    androidLatestVersion: config.androidLatestVersion,
    androidStoreUrl: config.androidStoreUrl,
    androidInternalMinVersion: config.androidInternalMinVersion,
    androidInternalLatestVersion: config.androidInternalLatestVersion,
  };
}

function formatUpdatedAt(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

type VersionFieldsProps = {
  minField: keyof AppVersionsFormValues;
  latestField: keyof AppVersionsFormValues;
  storeField?: keyof AppVersionsFormValues;
  register: ReturnType<typeof useForm<AppVersionsFormValues>>["register"];
  errors: ReturnType<typeof useForm<AppVersionsFormValues>>["formState"]["errors"];
};

function VersionFields({
  minField,
  latestField,
  storeField,
  register,
  errors,
}: VersionFieldsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor={minField}>Minimum version (force update below)</Label>
        <Input id={minField} placeholder="1.0.7" {...register(minField)} />
        {errors[minField] ? (
          <p className="text-sm text-danger">{errors[minField]?.message}</p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor={latestField}>Latest version (shown on update screen)</Label>
        <Input id={latestField} placeholder="1.1.0" {...register(latestField)} />
        {errors[latestField] ? (
          <p className="text-sm text-danger">{errors[latestField]?.message}</p>
        ) : null}
      </div>
      {storeField ? (
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={storeField}>Store / update URL</Label>
          <Input
            id={storeField}
            placeholder="https://apps.apple.com/app/id..."
            {...register(storeField)}
          />
          {errors[storeField] ? (
            <p className="text-sm text-danger">{errors[storeField]?.message}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function AppVersionsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.appVersions,
    queryFn: getAppVersionConfig,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<AppVersionsFormValues>({
    resolver: zodResolver(appVersionsFormSchema),
    defaultValues: {
      iosMinVersion: "0.0.0",
      iosLatestVersion: "0.0.0",
      iosStoreUrl: "",
      iosTestflightMinVersion: "0.0.0",
      iosTestflightLatestVersion: "0.0.0",
      iosTestflightUrl: "",
      androidMinVersion: "0.0.0",
      androidLatestVersion: "0.0.0",
      androidStoreUrl: "",
      androidInternalMinVersion: "0.0.0",
      androidInternalLatestVersion: "0.0.0",
    },
  });

  useEffect(() => {
    if (data) {
      reset(toFormValues(data));
    }
  }, [data, reset]);

  const saveMutation = useMutation({
    mutationFn: updateAppVersionConfig,
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.appVersions, updated);
      reset(toFormValues(updated));
      toast.success("App version settings saved.");
    },
    onError: (mutationError: Error) => {
      toast.error(mutationError.message || "Failed to save app version settings.");
    },
  });

  const onSubmit = handleSubmit((values) => {
    saveMutation.mutate(values);
  });

  const updatedAtLabel = formatUpdatedAt(data?.updatedAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">Settings</p>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-normal text-foreground">
              App Versions
            </h1>
            <Badge variant="secondary">Force update</Badge>
          </div>
          <p className="max-w-3xl text-sm leading-6 text-muted">
            Control minimum and latest app versions for production, TestFlight, and
            internal Android builds. When a user&apos;s installed version is below the
            minimum, they see the update screen on launch.
          </p>
          {updatedAtLabel ? (
            <p className="text-xs text-muted">Last updated {updatedAtLabel}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading version settings...
        </div>
      ) : null}

      {isError ? (
        <Card className="border-danger/30">
          <CardContent className="pt-6 text-sm text-danger">
            {(error as Error)?.message || "Failed to load app version settings."}
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError ? (
        <form onSubmit={onSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5" />
                iOS App Store
              </CardTitle>
              <CardDescription>
                Production users who installed from the App Store.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <VersionFields
                minField="iosMinVersion"
                latestField="iosLatestVersion"
                storeField="iosStoreUrl"
                register={register}
                errors={errors}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>iOS TestFlight</CardTitle>
              <CardDescription>
                TestFlight builds use these values. Bump{" "}
                <strong>Latest version</strong> when you submit a new build, and{" "}
                <strong>Minimum version</strong> when you want to force testers to
                update.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <VersionFields
                minField="iosTestflightMinVersion"
                latestField="iosTestflightLatestVersion"
                storeField="iosTestflightUrl"
                register={register}
                errors={errors}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Android Play Store</CardTitle>
              <CardDescription>
                Production Android users from Google Play.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <VersionFields
                minField="androidMinVersion"
                latestField="androidLatestVersion"
                storeField="androidStoreUrl"
                register={register}
                errors={errors}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Android Internal Testing</CardTitle>
              <CardDescription>
                Internal / test-track Android builds (preview APKs, internal testing).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <VersionFields
                minField="androidInternalMinVersion"
                latestField="androidInternalLatestVersion"
                register={register}
                errors={errors}
              />
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => data && reset(toFormValues(data))}
              disabled={!isDirty || saveMutation.isPending}
            >
              Reset
            </Button>
            <Button type="submit" disabled={!isDirty || saveMutation.isPending}>
              {saveMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save changes
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
