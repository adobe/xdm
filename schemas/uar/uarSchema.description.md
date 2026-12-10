The User Activity Regions (UAR) schema is a standard, non-extensible schema built on the XDM Individual Profile class.
It composes the IdentityMap field group and the Data capture region for Profile field group without introducing additional properties.

`xdm:identityMap` associates the record with identities keyed by identity namespace.
`xdm:userActivityRegions` maps region identifiers to `xdm:captureTimestamp` values indicating when profile data was captured in each region.
The accompanying example includes an ECID identity and capture timestamps for two regions.
