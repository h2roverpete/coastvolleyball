import FileDropTarget, {DropState} from "../editor/FileDropTarget";
import React from "react";
import {useRestApi} from "../../api/RestApi";
import {useSiteContext} from "../content/Site";


/**
 * Drop target for photo galleries.
 * Encapsulates the normal <FileDropTarget> and implements all upload functions.
 *
 * @param {GalleryData} galleryData                   Gallery data.
 * @param {RefObject<DropFunctions>} apiRef        Reference to the drop functions.
 * @param {function([PhotoData]):void} onPhotosAdded    Callback when one or more photos are added
 *
 * @constructor
 */
export default function GalleryDropTarget({galleryData, onPhotosAdded, apiRef}) {

  const {Galleries} = useRestApi();
  const {showErrorAlert} = useSiteContext();

  function uploadFile(file) {
    console.debug(`Uploading photo...`);
    apiRef.current?.setDropState(DropState.UPLOADING);
    Galleries.uploadPhoto(galleryData.SiteID, galleryData.GalleryID, file)
      .then((result) => {
        console.debug(`Photo uploaded successfully.`);
        apiRef.current?.setDropState(DropState.HIDDEN);
        onPhotosAdded?.([result]);
      })
      .catch(e => {
        apiRef.current?.setDropState(DropState.HIDDEN);
        showErrorAlert(`Error uploading photo.`, e);
      });
  }

  function uploadFiles(files) {
    apiRef.current?.setDropState(DropState.UPLOADING_MULTIPLE);
    const progress = {
      min: 0,
      max: files.length,
      now: 1
    };
    console.debug(`Uploading ${files.length} photos...`);
    apiRef.current?.setProgress(progress);
    const promises = [];
    for (const file of files) {
      promises.push(
        new Promise((resolve, reject) => {
            Galleries.uploadPhoto(galleryData.SiteID, galleryData.GalleryID, file)
              .then((result) => {
                console.debug(`Photo uploaded successfully.`);
                progress.now++;
                apiRef.current?.setProgress({...progress});
                resolve(result);
              }).catch(reject);
          }
        )
      )
    }
    runSequentialFunctions(promises).then((newPhotos) => {
      onPhotosAdded?.(newPhotos);
      apiRef.current?.setDropState(DropState.HIDDEN);
    }).catch(e => showErrorAlert(`Error uploading photos.`, e));
  }

  function onDropError(error) {
    apiRef.current?.setDropState(DropState.HIDDEN);
    showErrorAlert(error);
  }

  return <FileDropTarget
    ref={apiRef}
    onFileSelected={uploadFile}
    onFilesSelected={uploadFiles}
    onError={onDropError}
    multiple={true}
  />;
}

/**
 * Utility to run an Iterable of Promises serially.
 * Like Promise.all() but not concurrent.
 * Returns an array of all the resolved values.
 *
 * @param promiseFunctions {[Promise<any>]}
 * @returns {Promise<[any]>}
 */
function runSequentialFunctions(promiseFunctions) {
  return promiseFunctions.reduce((promiseChain, currentFunction) => {
    return promiseChain.then(resultsSoFar => {
      // Execute the current promise-returning function
      return currentFunction.then(currentResult => {
        // Concatenate the new result to the existing array of results
        return [...resultsSoFar, currentResult];
      });
    });
  }, Promise.resolve([])); // Start with a promise that resolves to an empty array
}