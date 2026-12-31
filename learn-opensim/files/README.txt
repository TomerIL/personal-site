Practice files for "Learn OpenSim", from the folder to the knee joint reaction force (3 to 12)

These are the files of the example recording. For your own recording, use the page "Make your own files" of the guide.

1. Unpack everything into one folder, for example Documents/walk.
2. The model is not in here. RajagopalLaiUhlrich2023.osim comes with OpenSim, in Models/Rajagopal.
3. Follow the steps of the guide. If you start at "Add the ground reaction force" (9), do "Scale the model" (5) first
   (it takes a minute) and copy results/walk_ik.mot into this folder.
4. check_sheet.csv is an empty table for your own checks in all steps.

Source of the recordings: Scherpereel K, Molinaro D, Inan O, Shepherd M, Young A (2023). A human lower-limb
biomechanics and wearable sensors dataset during cyclic and non-cyclic activities. Scientific Data 10:924.
doi:10.1038/s41597-023-02840-6. Licence: CC BY 4.0. Participant AB09, trials static_2 and normal_walk_1.
What was changed: the axes were turned to those of OpenSim and the person to face along x; everything was filtered
at 6 Hz; 18.4 seconds were cut out; six calculated joint centres were added. In walk_grf.mot the sign of the plates'
origin was corrected and the zero offset of the unloaded plates was subtracted ("Add the ground reaction force", 9, explains why). stored_grf.mot holds the
forces without these two corrections, and shifted_grf.mot the repaired forces moved 1 cm forward. Use neither for results.

Source of the normative band in results/strides.csv: Fukuchi CA, Fukuchi RK, Duarte M (2018). A public dataset of
overground and treadmill walking kinematics and kinetics in healthy individuals. PeerJ 6:e4640. doi:10.7717/peerj.4640.
Licence: CC BY 4.0. Mean and standard deviation of the 23 young adults who walked at 1.1 to 1.3 m/s on a treadmill.
