$ErrorActionPreference = "Stop"

$appFile = Join-Path (Get-Location) "App.js"
if (!(Test-Path $appFile)) {
  throw "App.js not found. Open the mobile folder in VS Code and run this script there."
}

$source = Get-Content $appFile -Raw

if ($source -notmatch 'async function removeDuplicateProducts\(\)') {
  $function = @'

  // Remove duplicate Firestore documents for the 50 known seed product IDs.
  // Keeps one document per product ID, preferring a document that already has an imageUrl.
  async function removeDuplicateProducts() {
    Alert.alert(
      'Remove duplicate products?',
      'This will keep one Firestore document for each known AquaPure product ID and delete only duplicate product documents. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);

              const snap = await getDocs(collection(db, 'products'));
              const knownIds = new Set(seedProducts.map(p => p.id));
              const groups = new Map();

              snap.docs.forEach(productDoc => {
                const data = productDoc.data();
                const productId = data.id;

                if (!knownIds.has(productId)) return;

                if (!groups.has(productId)) groups.set(productId, []);
                groups.get(productId).push(productDoc);
              });

              const missingIds = seedProducts
                .map(p => p.id)
                .filter(id => !groups.has(id));

              const duplicateGroups = [...groups.entries()]
                .filter(([, docs]) => docs.length > 1);

              const duplicateCount = duplicateGroups.reduce(
                (sum, [, docs]) => sum + docs.length - 1,
                0
              );

              if (duplicateCount === 0) {
                Alert.alert(
                  'No duplicates found',
                  `Known products found: ${groups.size}. Missing known products: ${missingIds.length}. No documents were deleted.`
                );
                return;
              }

              // Firestore batch limit is 500 operations. This cleanup should
              // remove at most 200 duplicates from a 250-document / 50-product catalog.
              const batch = writeBatch(db);
              let deleted = 0;

              duplicateGroups.forEach(([, docs]) => {
                const sorted = [...docs].sort((a, b) => {
                  const aHasImage = Boolean(a.data().imageUrl);
                  const bHasImage = Boolean(b.data().imageUrl);
                  if (aHasImage !== bHasImage) return aHasImage ? -1 : 1;
                  return a.id.localeCompare(b.id);
                });

                // Keep the first document (prefer one with an image URL).
                sorted.slice(1).forEach(duplicateDoc => {
                  batch.delete(doc(db, 'products', duplicateDoc.id));
                  deleted += 1;
                });
              });

              await batch.commit();

              Alert.alert(
                'Duplicate cleanup complete',
                `${deleted} duplicate documents deleted. ${groups.size} unique known product IDs remain. Missing known product IDs: ${missingIds.length}.`
              );
            } catch (e) {
              Alert.alert('Cleanup error', e.message);
            } finally {
              setBusy(false);
            }
          }
        }
      ]
    );
  }
'@

  $marker = '  if (!user) {'
  if (!$source.Contains($marker)) {
    throw "Could not find the App.js insertion point. No changes made."
  }
  $source = $source.Replace($marker, $function + "`r`n`r`n" + $marker)
}

if ($source -notmatch "title=\{busy \? 'Please wait\.\.\.' : 'Remove duplicate products'\}") {
  $buttonMarker = @'
                <Btn
                  title={busy ? 'Updating images...' : 'Update 50 product images'}
                  onPress={updateProductImages}
                  disabled={busy}
                />
'@
  if (!$source.Contains($buttonMarker)) {
    throw "Could not find the existing Update 50 product images button. No changes made."
  }

  $cleanupButton = @'
                <Btn
                  title={busy ? 'Please wait...' : 'Remove duplicate products'}
                  onPress={removeDuplicateProducts}
                  disabled={busy}
                  kind="danger"
                />
'@
  $source = $source.Replace($buttonMarker, $buttonMarker + $cleanupButton)
}

Set-Content -Path $appFile -Value $source -Encoding UTF8
Write-Host "App.js updated successfully. Restart Expo and use the new Remove duplicate products button in Profile > Admin tools." -ForegroundColor Green
